import os
import io
import torch
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from torchvision import transforms
from dotenv import load_dotenv
from supabase import create_client
from datetime import datetime

from model import FakeRealModel

# --- Load environment variables ---
load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# --- Load model ---
MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "best_model.pth")

device = "cuda" if torch.cuda.is_available() else "cpu"

model = FakeRealModel(pretrained=False)
model.load_state_dict(torch.load(MODEL_PATH, map_location=device))
model.to(device)
model.eval()

# --- Preprocessing (matches training notebook) ---
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    )
])

# --- FastAPI app ---
app = FastAPI(title="Deepfake Detection API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "Deepfake Detection API is running"}


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    # Validate file type
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(status_code=400, detail="Invalid file type. Upload a JPEG, PNG, or WebP image.")

    try:
        # Read and preprocess image
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
        input_tensor = transform(image).unsqueeze(0).to(device)

        # Run inference
        with torch.no_grad():
            output = model(input_tensor)
            probability = output.item()

        # Original: 0 = Fake, 1 = Real
        # Flipped per user request: probability >= 0.5 => Fake, else Real
        if probability >= 0.5:
            label = "Fake"
            confidence = probability * 100
        else:
            label = "Real"
            confidence = (1 - probability) * 100

        confidence = round(confidence, 2)

        # Save to Supabase
        supabase.table("predictions").insert({
            "filename": file.filename,
            "label": label,
            "confidence": confidence,
            "created_at": datetime.utcnow().isoformat()
        }).execute()

        return {
            "filename": file.filename,
            "label": label,
            "confidence": confidence
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/history")
def history():
    try:
        response = supabase.table("predictions").select("*").order("created_at", desc=True).execute()
        return response.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
