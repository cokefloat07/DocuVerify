from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..models.models import VerificationSession, Document, ComparisonResult
from ..schemas.schemas import VerifyResponse
from ..services.extraction_service import extract_document_data
from ..services.comparison_service import compare_extracted_data
from ..services.eligibility_service import determine_eligibility
import itertools

router = APIRouter(prefix="/verify", tags=["Verify"])

@router.post("/{session_id}", response_model=VerifyResponse)
async def verify_session(session_id: str, db: Session = Depends(get_db)):
    session = db.query(VerificationSession).filter(VerificationSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.documents:
        raise HTTPException(status_code=400, detail="No documents in session")

    # Idempotency guard: if already verified, return cached result
    if session.overall_score is not None:
        print(f"[Verify] Session {session_id} already verified. Returning cached result.")
        return VerifyResponse(
            session_id=session_id,
            overall_score=session.overall_score,
            eligible=session.eligible,
            message=session.message
        )

    # Extraction
    for doc in session.documents:
        if not doc.extracted_data:
            print(f"[Verify] Extracting from: {doc.file_path}")
            extracted = extract_document_data(doc.file_path)
            print(f"[Verify] Extracted: {extracted}")
            doc.extracted_data = extracted
            db.add(doc)

    db.commit()
    db.refresh(session)

    # Cross Verification — build pairs once
    docs = session.documents
    comparisons_avg = []

    if len(docs) > 1:
        pairs = list(itertools.combinations(docs, 2))
        for d1, d2 in pairs:
            scores = compare_extracted_data(d1.extracted_data or {}, d2.extracted_data or {})
            valid_scores = list(scores.values())
            avg_score = sum(valid_scores) / len(valid_scores) if valid_scores else 0.0

            comp = ComparisonResult(
                session_id=session_id,
                doc1_id=d1.id,
                doc2_id=d2.id,
                field_scores=scores,
                average_score=avg_score
            )
            db.add(comp)
            comparisons_avg.append(avg_score)

        total_avg_score = sum(comparisons_avg) / len(comparisons_avg) if comparisons_avg else 0.0
    else:
        total_avg_score = 1.0

    session.overall_score = total_avg_score
    eligible, message = determine_eligibility(total_avg_score)
    session.eligible = eligible
    session.message = message
    db.add(session)
    db.commit()

    return VerifyResponse(
        session_id=session_id,
        overall_score=total_avg_score,
        eligible=eligible,
        message=message
    )
