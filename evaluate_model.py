"""
Test your skin cancer model on test dataset
Run this to evaluate accuracy per class
"""

import torch
import torch.nn.functional as F
import torchvision.transforms as transforms
from torch.utils.data import DataLoader, ImageFolder
import timm
from sklearn.metrics import classification_report, confusion_matrix
import numpy as np
import os

# ═════════════════════════════════════════
# CONFIGURATION
# ═════════════════════════════════════════
TEST_DIR = "path/to/your/test/directory"  # UPDATE THIS
MODEL_PATH = "model/best_dermai_v2.pt"
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
BATCH_SIZE = 32
IMG_SIZE = 380

classes = ['AKIEC', 'BCC', 'BKL', 'DF', 'MEL', 'NV', 'VASC']

print(f"Device: {DEVICE}")
print(f"Testing on: {TEST_DIR}")
print("=" * 60)

# ═════════════════════════════════════════
# LOAD MODEL
# ═════════════════════════════════════════
print("Loading model...")
model = timm.create_model('efficientnet_b4', pretrained=False, num_classes=7)

checkpoint = torch.load(MODEL_PATH, map_location=DEVICE)
if isinstance(checkpoint, dict):
    if 'model_state_dict' in checkpoint:
        model.load_state_dict(checkpoint['model_state_dict'])
    elif 'state_dict' in checkpoint:
        model.load_state_dict(checkpoint['state_dict'])
    else:
        model.load_state_dict(checkpoint)
else:
    model = checkpoint

model = model.to(DEVICE)
model.eval()
print("✅ Model loaded")

# ═════════════════════════════════════════
# LOAD TEST DATA
# ═════════════════════════════════════════
transform = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std=[0.229, 0.224, 0.225]
    ),
])

test_dataset = ImageFolder(TEST_DIR, transform=transform)
test_loader = DataLoader(test_dataset, batch_size=BATCH_SIZE, shuffle=False)

print(f"✅ Test set loaded: {len(test_dataset)} images")

# ═════════════════════════════════════════
# EVALUATE
# ═════════════════════════════════════════
print("\nEvaluating...")

all_preds = []
all_labels = []

with torch.no_grad():
    for images, labels in test_loader:
        images = images.to(DEVICE)
        outputs = model(images)
        preds = outputs.argmax(1)
        
        all_preds.extend(preds.cpu().numpy())
        all_labels.extend(labels.numpy())

all_preds = np.array(all_preds)
all_labels = np.array(all_labels)

# ═════════════════════════════════════════
# RESULTS
# ═════════════════════════════════════════
accuracy = (all_preds == all_labels).mean()
print(f"\n{'='*60}")
print(f"Overall Accuracy: {accuracy:.2%}")
print(f"{'='*60}\n")

print("Classification Report:")
print(classification_report(all_labels, all_preds, target_names=classes))

print("\nConfusion Matrix:")
cm = confusion_matrix(all_labels, all_preds)
print(cm)

# Per-class analysis
print(f"\n{'='*60}")
print("Per-Class Metrics:")
print(f"{'='*60}")
for i, cls in enumerate(classes):
    tp = cm[i, i]
    fn = cm[i, :].sum() - tp
    fp = cm[:, i].sum() - tp
    
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0
    
    count = (all_labels == i).sum()
    print(f"{cls:8s}: Recall={recall:.2%}  Precision={precision:.2%}  N={count}")

print(f"\n⚠️  Classes with low recall (<80%) need improvement!")
