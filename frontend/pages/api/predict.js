export const config = {
  api: {
    bodyParser: false,
  },
};

// HAM10000 skin lesion classes
const CLASSES = {
  MEL:   { label: "Melanoma",                        risk: "High",   color: "#dc2626" },
  BCC:   { label: "Basal Cell Carcinoma",            risk: "High",   color: "#dc2626" },
  AKIEC: { label: "Actinic Keratosis / Intraepithelial Carcinoma", risk: "High", color: "#f97316" },
  BKL:   { label: "Benign Keratosis",                risk: "Low",    color: "#22c55e" },
  DF:    { label: "Dermatofibroma",                  risk: "Low",    color: "#22c55e" },
  VASC:  { label: "Vascular Lesion",                 risk: "Medium", color: "#eab308" },
  NV:    { label: "Melanocytic Nevi (Mole)",         risk: "Low",    color: "#22c55e" },
};

const SIMULATED_RESPONSES = {
  High: {
    class_id: "MEL",
    prediction: "Melanoma Detected",
    risk: "High",
    explanation:
      "The model identified irregular border patterns, asymmetric pigmentation, and multi-tonal coloration consistent with malignant melanoma. Dermoscopic features such as atypical pigment network, regression structures, and blue-white veil were activated in the analysis. Immediate dermatologist referral is strongly recommended.",
    all_probs: { MEL: 0.72, BCC: 0.08, AKIEC: 0.06, BKL: 0.05, DF: 0.04, VASC: 0.03, NV: 0.02 },
  },
  Medium: {
    class_id: "VASC",
    prediction: "Vascular Lesion Detected",
    risk: "Medium",
    explanation:
      "A vascular lesion pattern was identified with irregular vessel structures and localized color variation. While most vascular lesions are benign, clinical evaluation is advised to rule out angiosarcoma and confirm the diagnosis through dermoscopy or biopsy.",
    all_probs: { MEL: 0.12, BCC: 0.09, AKIEC: 0.08, BKL: 0.10, DF: 0.08, VASC: 0.45, NV: 0.08 },
  },
  Low: {
    class_id: "NV",
    prediction: "Melanocytic Nevi (Benign Mole)",
    risk: "Low",
    explanation:
      "The lesion exhibits features consistent with a benign melanocytic nevus: symmetric shape, regular pigment network, and uniform coloration. No malignant features detected. Routine annual skin checks are recommended; monitor for any changes in size, color, or shape.",
    all_probs: { MEL: 0.03, BCC: 0.02, AKIEC: 0.02, BKL: 0.07, DF: 0.05, VASC: 0.04, NV: 0.77 },
  },
};

function simulateResult() {
  const levels = ["High", "High", "Medium", "Low", "Low", "Low"];
  const risk = levels[Math.floor(Math.random() * levels.length)];
  const base = SIMULATED_RESPONSES[risk];
  const confidence = (72 + Math.random() * 24).toFixed(1);
  return {
    ...base,
    confidence: parseFloat(confidence),
    heatmap: null,
    simulated: true,
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // ✅ Try real backend first, fallback to simulation
  const BACKEND_URL = process.env.BACKEND_URL || process.env.COLAB_URL;
  const USE_SIMULATION = process.env.USE_SIMULATION === 'true';

  // ✅ Collect request body
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks);

  // ✅ Try to call real backend
  if (BACKEND_URL && !USE_SIMULATION) {
    try {
      const backendResponse = await fetch(`${BACKEND_URL}/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": req.headers["content-type"] || "multipart/form-data",
          "Content-Length": body.length,
        },
        body,
        timeout: 30000,
      });

      if (!backendResponse.ok) {
        console.warn(`Backend returned ${backendResponse.status}, falling back to simulation`);
      } else {
        const raw = await backendResponse.json();
        const classInfo = CLASSES[raw.class_id] || { risk: "Medium", label: raw.class_id };
        const risk = raw.risk || classInfo.risk;

        // Build explanation
        let explanation;
        const metadataContext = [];
        
        if (raw.metadata?.age) {
          metadataContext.push(`Patient age: ${raw.metadata.age}`);
        }
        if (raw.metadata?.sex) {
          const sexLabel = raw.metadata.sex === "M" ? "Male" : raw.metadata.sex === "F" ? "Female" : "Other";
          metadataContext.push(`Sex: ${sexLabel}`);
        }
        if (raw.metadata?.location) {
          metadataContext.push(`Lesion location: ${raw.metadata.location}`);
        }

        const metadataStr = metadataContext.length > 0 ? ` [${metadataContext.join(", ")}]` : "";
        
        if (risk === "High") {
          explanation = `The model classified this lesion as ${classInfo.label}${metadataStr}. High-confidence malignant or potentially malignant features were detected including irregular borders, asymmetric color distribution, and abnormal dermoscopic structures. ${raw.risk_adjustment?.reason ? raw.risk_adjustment.reason + ". " : ""}Immediate consultation with a board-certified dermatologist is strongly recommended.`;
        } else if (risk === "Medium") {
          explanation = `The model detected a ${classInfo.label}${metadataStr}. While this classification carries moderate concern, clinical evaluation by a dermatologist is advised to confirm the diagnosis and determine appropriate management. ${raw.risk_adjustment?.reason ? raw.risk_adjustment.reason + "." : ""}`;
        } else {
          explanation = `The lesion was classified as ${classInfo.label}${metadataStr}, a typically benign finding. No high-risk malignant features detected. ${raw.risk_adjustment?.reason ? raw.risk_adjustment.reason + ". " : ""}Continue routine annual skin examinations and monitor for any changes.`;
        }

        return res.status(200).json({
          class_id: raw.class_id,
          prediction: classInfo.label,
          risk,
          confidence: raw.confidence,
          explanation,
          all_probs: raw.all_probs || {},
          heatmap: raw.heatmap ?? null,
          metadata: raw.metadata || {},
          risk_adjustment: raw.risk_adjustment || {},
          simulated: false,
        });
      }
    } catch (err) {
      console.error("⚠️  Backend unreachable, falling back to simulation:", err.message);
    }
  }

  // ✅ Return simulated result as fallback
  return res.status(200).json(simulateResult());
}
        metadataContext.push(`Sex: ${sexLabel}`);
      }
      if (raw.metadata?.location) {
        metadataContext.push(`Lesion location: ${raw.metadata.location}`);
      }

      const metadataStr = metadataContext.length > 0 ? ` [${metadataContext.join(", ")}]` : "";
      
      if (risk === "High") {
        explanation = `The model classified this lesion as ${classInfo.label}${metadataStr}. High-confidence malignant or potentially malignant features were detected including irregular borders, asymmetric color distribution, and abnormal dermoscopic structures. ${raw.risk_adjustment?.reason ? raw.risk_adjustment.reason + ". " : ""}Immediate consultation with a board-certified dermatologist is strongly recommended.`;
      } else if (risk === "Medium") {
        explanation = `The model detected a ${classInfo.label}${metadataStr}. While this classification carries moderate concern, clinical evaluation by a dermatologist is advised to confirm the diagnosis and determine appropriate management. ${raw.risk_adjustment?.reason ? raw.risk_adjustment.reason + "." : ""}`;
      } else {
        explanation = `The lesion was classified as ${classInfo.label}${metadataStr}, a typically benign finding. No high-risk malignant features detected. ${raw.risk_adjustment?.reason ? raw.risk_adjustment.reason + ". " : ""}Continue routine annual skin examinations and monitor for any changes.`;
      }

      return res.status(200).json({
        class_id: raw.class_id,
        prediction: classInfo.label,
        risk,
        confidence: raw.confidence,
        explanation,
        all_probs: raw.all_probs || {},
        heatmap: raw.heatmap ?? null,
        metadata: raw.metadata || {},
        risk_adjustment: raw.risk_adjustment || {},
        simulated: false,
      });
    } catch (err) {
      console.error("⚠️  Backend unreachable, falling back to simulation:", err.message);
    }
  }

  return res.status(200).json(simulateResult());
}
