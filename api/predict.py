import json
import os
import torch
import timm
from PIL import Image
from io import BytesIO
import base64
import numpy as np
from torchvision import transforms

# ✅ Model initialization (runs once on cold start)
MODEL_PATH = os.environ.get('MODEL_PATH', '/tmp/best_dermai_v2.pt')
DEVICE = 'cpu'
MODEL = None
CLASSES = ['AKIEC', 'BCC', 'BKL', 'DF', 'MEL', 'NV', 'VASC']
CLASS_RISK = {
    'MEL': 'High',
    'BCC': 'High', 
    'AKIEC': 'High',
    'BKL': 'Low',
    'DF': 'Low',
    'VASC': 'Medium',
    'NV': 'Low'
}

def load_model():
    """Load model on first request (cold start)"""
    global MODEL
    if MODEL is None:
        try:
            # Load checkpoint
            checkpoint = torch.load(MODEL_PATH, map_location=DEVICE)
            
            # Create model
            model = timm.create_model('efficientnet_b4', pretrained=False, num_classes=7)
            
            # Load weights
            if isinstance(checkpoint, dict) and 'model_state_dict' in checkpoint:
                model.load_state_dict(checkpoint['model_state_dict'])
            else:
                model.load_state_dict(checkpoint)
            
            model.eval()
            MODEL = model
            print("✅ Model loaded successfully")
        except Exception as e:
            print(f"❌ Model loading failed: {e}")
            raise

def predict_image(image_data):
    """Predict skin lesion class from image data"""
    try:
        # Load model if not already loaded
        load_model()
        
        # Parse image
        if isinstance(image_data, str):
            # Base64 encoded string
            if image_data.startswith('data:image'):
                image_data = image_data.split(',')[1]
            image_bytes = base64.b64decode(image_data)
            img = Image.open(BytesIO(image_bytes)).convert('RGB')
        else:
            img = image_data
        
        # Preprocess
        transform = transforms.Compose([
            transforms.Resize((380, 380)),
            transforms.ToTensor(),
            transforms.Normalize(
                mean=[0.485, 0.456, 0.406],
                std=[0.229, 0.224, 0.225]
            ),
        ])
        
        x = transform(img).unsqueeze(0).to(DEVICE)
        
        # Inference
        with torch.no_grad():
            output = MODEL(x)
            probs = torch.softmax(output, dim=1)[0].cpu().numpy()
        
        # Get prediction
        pred_idx = int(np.argmax(probs))
        class_id = CLASSES[pred_idx]
        confidence = float(probs[pred_idx]) * 100
        
        # Build response
        return {
            'class_id': class_id,
            'prediction': class_id,
            'risk': CLASS_RISK.get(class_id, 'Medium'),
            'confidence': round(confidence, 1),
            'all_probs': {CLASSES[i]: round(float(probs[i]), 6) for i in range(7)},
            'inference_ms': 0,
            'tta': False
        }
    
    except Exception as e:
        raise Exception(f"Prediction failed: {str(e)}")

def handler(request):
    """Vercel serverless function handler"""
    if request.method == 'POST':
        try:
            # Parse request
            content_type = request.headers.get('Content-Type', '')
            
            if 'application/json' in content_type:
                data = json.loads(request.body)
                image_data = data.get('image')
            else:
                # Handle multipart form data
                image_data = request.files.get('image')
            
            if not image_data:
                return {
                    'statusCode': 400,
                    'body': json.dumps({'error': 'No image provided'})
                }
            
            # Run prediction
            result = predict_image(image_data)
            
            return {
                'statusCode': 200,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps(result)
            }
        
        except Exception as e:
            return {
                'statusCode': 500,
                'headers': {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*'
                },
                'body': json.dumps({'error': str(e)})
            }
    
    elif request.method == 'GET':
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps({
                'status': 'ok',
                'model': 'EfficientNet-B4',
                'classes': CLASSES
            })
        }
    
    else:
        return {
            'statusCode': 405,
            'body': json.dumps({'error': 'Method not allowed'})
        }
