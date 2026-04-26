from pydantic import BaseModel, ConfigDict
from typing import List, Dict, Optional, Any

class UploadResponse(BaseModel):
    session_id: str
    filenames: List[str]

class ExtractedData(BaseModel):
    name: Optional[str] = None
    dob: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class DocumentResult(BaseModel):
    id: str
    filename: str
    extracted_data: Optional[ExtractedData] = None

    model_config = ConfigDict(from_attributes=True)

class ComparisonResultModel(BaseModel):
    doc1_id: str
    doc2_id: str
    field_scores: Dict[str, float]
    average_score: float

    model_config = ConfigDict(from_attributes=True)

class VerifyResponse(BaseModel):
    session_id: str
    overall_score: float
    eligible: bool
    message: str

class SessionResult(BaseModel):
    session_id: str
    documents: List[DocumentResult]
    comparisons: List[ComparisonResultModel]
    overall_score: Optional[float] = None
    eligible: Optional[bool] = None
    message: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
