# Document Verification Web Application

This document outlines the plan for building the full-stack web application for identity document verification.

## Goal
To build a secure, scalable web application that allows users to upload multiple identity documents. The system will extract personal information using Gemini API (with Tesseract/spaCy fallback), cross-verify the data using fuzzy matching, compute similarity scores, and provide an eligibility decision for passport application. The backend will be built with FastAPI (Python 3.11) and the frontend with React (Vite + JS).

> [!WARNING]
> ## User Review Required
> - **Database choice**: I plan to use **SQLite** for development to get things running quickly. Please confirm if this is acceptable or if you'd prefer to start with PostgreSQL via Docker Compose immediately.
> - **Containerization**: Do you want Docker and Docker Compose setup for the application right away, or should we build and test it locally first?
> - **Tesseract Installation**: Tesseract OCR requires system-level installation. Have you installed Tesseract OCR on your Windows machine, or should we rely primarily on Gemini API for extraction?

## Proposed Changes

### Backend Setup (`c:\games\DocuVerify\backend\`)
We will create a FastAPI application with the following structure:
- **`backend/requirements.txt`**: List of dependencies (`fastapi`, `uvicorn`, `sqlalchemy`, `google-generativeai`, `pytesseract`, `spacy`, `thefuzz`, `python-multipart`, `pillow`, `pdfplumber`, etc.)
- **`backend/app/main.py`**: FastAPI application entry point with CORS configured for the frontend.
- **`backend/app/config.py`**: Configuration management to handle `EXTRACTION_BACKEND` and `GEMINI_API_KEY`.
- **`backend/app/models/`**: SQLAlchemy database models (`VerificationSession`, `Document`, `ComparisonResult`).
- **`backend/app/schemas/`**: Pydantic schemas for request and response validation.
- **`backend/app/routers/`**:
  - `upload.py`: Handling file uploads (max 5 files, 10MB each) and initializing a session.
  - `verify.py`: Triggering the extraction and cross-verification process.
  - `results.py`: Fetching detailed verification results.
- **`backend/app/services/`**:
  - `extraction_service.py`: Orchestrator to route extraction to Gemini or OCR.
  - `gemini_service.py`: Implementation of `google-generativeai` multimodal requests.
  - `ocr_service.py`: Tesseract and spaCy fallback extraction logic.
  - `comparison_service.py`: Fuzzy matching and cross-verification using `thefuzz`.
  - `eligibility_service.py`: Computing overall scores and making eligibility decisions.
- **`backend/app/utils/`**: Helper functions for text normalization and file validation.

### Frontend Setup (`c:\games\DocuVerify\frontend\`)
We will initialize a new React project using Vite:
- **Project Init**: Run `npx create-vite@latest frontend --template react` (JS only).
- **Styling**: Install and configure Tailwind CSS for modern, responsive styling.
- **Routing**: Setup `react-router-dom` for navigation.
- **Components**:
  - `UploadForm`: Multi-file drag-and-drop or select interface.
  - `ProcessingView`: Loading states and progress indication.
  - `ResultsView`: Displaying extracted data, pairwise similarities, and the final eligibility message.
  - `DocumentCard`: Displaying individual document details.
- **API Integration**: Use `axios` or native `fetch` to communicate with the FastAPI backend.

## Verification Plan

### Automated/Unit Tests
- Verify configuration parsing and backend service selection (Gemini vs OCR).
- Write tests for the fuzzy matching (`comparison_service.py`) to ensure scores are calculated correctly.
- Test normalization logic for names, DOB, and addresses.

### Manual Verification
- Start the FastAPI backend and React frontend locally.
- Upload sample test documents (mix of PDF, JPG, PNG).
- Verify the API routes handle the upload correctly and trigger extraction.
- Validate that Gemini API correctly parses the document and falls back gracefully.
- Confirm the frontend displays a dynamic, aesthetic UI matching the design requirements.
