import uuid
from sqlalchemy import Column, String, Float, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from ..database import Base

class VerificationSession(Base):
    __tablename__ = "verification_sessions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    overall_score = Column(Float, nullable=True)
    eligible = Column(Boolean, nullable=True)
    message = Column(String, nullable=True)
    
    documents = relationship("Document", back_populates="session", cascade="all, delete-orphan")
    comparisons = relationship("ComparisonResult", back_populates="session", cascade="all, delete-orphan")

class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String, ForeignKey("verification_sessions.id"))
    filename = Column(String)
    file_path = Column(String)
    extracted_data = Column(JSON, nullable=True)  # Store parsed fields: name, dob, address, city
    
    session = relationship("VerificationSession", back_populates="documents")

class ComparisonResult(Base):
    __tablename__ = "comparison_results"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String, ForeignKey("verification_sessions.id"))
    doc1_id = Column(String, ForeignKey("documents.id"))
    doc2_id = Column(String, ForeignKey("documents.id"))
    field_scores = Column(JSON)  # e.g., {"name": 0.95, "dob": 1.0, "address": 0.8}
    average_score = Column(Float)
    
    session = relationship("VerificationSession", back_populates="comparisons")
