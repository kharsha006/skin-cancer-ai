from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
import torch
import torchvision.transforms as transforms
import io
import timm

app = FastAPI()

# ✅ Enable CORS for localhost development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 🔥 DEBUG: check what is inside model file
checkpoint = torch.load("model/best_dermai_v2.pt", map_location="cpu")

print("TYPE:", type(checkpoint))

if isinstance(checkpoint, dict):
    print("KEYS:", checkpoint.keys())

# ✅ Build model
model = timm.create_model('efficientnet_b4', pretrained=False, num_classes=7)

# ✅ Load weights safely
if isinstance(checkpoint, dict):
    if 'model_state_dict' in checkpoint:
        model.load_state_dict(checkpoint['model_state_dict'])
    elif 'state_dict' in checkpoint:
        model.load_state_dict(checkpoint['state_dict'])
    else:
        model.load_state_dict(checkpoint)
else:
    model = checkpoint

model.eval()

classes = ['AKIEC','BCC','BKL','DF','MEL','NV','VASC']

# ✅ ImageNet normalization (critical for EfficientNet)
transform = transforms.Compose([
    transforms.Resize((380, 380)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    ),
])

@app.get("/")
def home():
    return {"message": "API running"}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    image = Image.open(io.BytesIO(await file.read())).convert("RGB")
    img = transform(image).unsqueeze(0)

    with torch.no_grad():
        output = model(img)
        pred = output.argmax(1).item()
        probs = torch.softmax(output, dim=1)[0]

    return {
        "prediction": classes[pred],
        "class_id": classes[pred],
        "confidence": float(probs[pred]),
        "all_probs": {classes[i]: float(probs[i]) for i in range(len(classes))}
    }

@app.post("/analyze")
async def analyze(file: UploadFile = File(...), age: str = "", sex: str = "", location: str = ""):
    """
    Analyze skin lesion with optional patient metadata.
    
    Parameters:
    - file: Image file
    - age: Patient age (optional)
    - sex: Patient sex - M/F/O (optional)
    - location: Lesion location (optional)
    
    Returns enhanced prediction with metadata-aware adjustments.
    """
    image = Image.open(io.BytesIO(await file.read())).convert("RGB")
    img = transform(image).unsqueeze(0)

    with torch.no_grad():
        output = model(img)
        pred = output.argmax(1).item()
        probs = torch.softmax(output, dim=1)[0]
    
    prediction = classes[pred]
    confidence = float(probs[pred])
    all_probs = {classes[i]: float(probs[i]) for i in range(len(classes))}
    
    # ✅ Metadata-aware risk adjustment (medical knowledge-based)
    # This implements clinical correlations without retraining
    risk_adjustment = _apply_metadata_adjustment(prediction, age, sex, location, all_probs)
    
    return {
        "class_id": prediction,
        "prediction": prediction,
        "confidence": confidence,
        "all_probs": all_probs,
        "metadata": {
            "age": age,
            "sex": sex,
            "location": location
        },
        "risk_adjustment": risk_adjustment
    }

def _apply_metadata_adjustment(prediction, age, sex, location, probs):
    """
    Apply clinical knowledge-based adjustments to prediction based on patient metadata.
    This is a simplified implementation; ideally the model would be retrained with these features.
    
    Medical facts:
    - Melanoma (MEL): ↑ risk with age, slightly ↑ in males, ↑ on back/trunk
    - BCC: ↑ with age, common on face/head
    - AKIEC: ↑ with age, sun exposure areas
    - MEL/BCC/AKIEC: lower in protected areas (legs under clothes)
    """
    adjustment = {"applied": False, "reason": ""}
    
    try:
        age_val = int(age) if age else None
    except:
        age_val = None
    
    # Age-based adjustments
    if age_val:
        if age_val > 60 and prediction in ["MEL", "BCC", "AKIEC"]:
            adjustment["confidence_boost"] = 0.05  # Slight boost for high-risk age
            adjustment["applied"] = True
            adjustment["reason"] = f"Age {age_val}: Higher risk age group for {prediction}"
        elif age_val < 30 and prediction == "MEL":
            adjustment["confidence_boost"] = -0.02  # Slight reduction for young MEL
            adjustment["applied"] = True
            adjustment["reason"] = f"Age {age_val}: Melanoma less common in this age group"
    
    # Sex-based adjustments (slight differences in epidemiology)
    if sex == "M" and prediction == "MEL":
        adjustment["sex_note"] = "Males: Slightly higher melanoma risk"
    elif sex == "F" and prediction == "BCC":
        adjustment["sex_note"] = "Females: Higher BCC rates in some regions"
    
    # Location-based adjustments
    location_to_risk = {
        "back": {"MEL": 0.08, "BCC": 0.05},  # Back: high MEL risk (sun exposure)
        "chest": {"MEL": 0.06, "BCC": 0.04},
        "face": {"BCC": 0.10, "MEL": 0.04},  # Face: high BCC risk
        "hands": {"BCC": 0.12, "AKIEC": 0.08},  # Hands: actinic damage
        "legs": {"MEL": -0.05, "BCC": -0.03},  # Protected area, lower risk
        "feet": {"MEL": -0.05}  # Protected, but be cautious with sole lesions
    }
    
    if location in location_to_risk:
        boost = location_to_risk[location].get(prediction, 0)
        if boost != 0:
            adjustment["location_boost"] = boost
            adjustment["applied"] = True
            direction = "increases" if boost > 0 else "decreases"
            adjustment["reason"] = f"Location '{location}' typically {direction} {prediction} risk"
    
    return adjustment

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)