from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from typing import List
import shutil
import uuid
import os
from pathlib import Path
from ..schemas.schemas import UploadResponse
from ..database import get_db
from ..models.models import VerificationSession, Document
from sqlalchemy.orm import Session
from ..config import settings

router = APIRouter(prefix="/upload", tags=["Upload"])

@router.post("/", response_model=UploadResponse)
async def upload_documents(
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db)
):
    if len(files) > 5:
        raise HTTPException(status_code=400, detail="Maximum 5 files allowed.")
    
    session_id = str(uuid.uuid4())
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    
    session_db = VerificationSession(id=session_id)
    db.add(session_db)
    
    saved_files = []
    
    for file in files:
        ext = Path(file.filename).suffix.lower()
        if ext not in [".pdf", ".jpg", ".jpeg", ".png"]:
            raise HTTPException(status_code=400, detail=f"Invalid file type: {file.filename}")
            
        file_id = str(uuid.uuid4())
        safe_filename = f"{file_id}{ext}"
        file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        doc = Document(id=file_id, session_id=session_id, filename=file.filename, file_path=file_path)
        db.add(doc)
        saved_files.append(file.filename)
        
    db.commit()
    
    return UploadResponse(session_id=session_id, filenames=saved_files)
