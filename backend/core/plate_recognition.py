"""
ANPR Plate Recognition — Kenyan Number Plates (Optimised for Speed).

Handles single-line and two-line plates, yellow and white backgrounds.
Key optimisations vs previous version:
  - Max 3 plate candidates (was unlimited)
  - 3 preprocessing strategies (was 6)
  - 1 PSM mode per call (was 3)
  - EARLY EXIT: stops as soon as a valid Kenyan plate is found with good confidence
  - Two-line OCR only on square-shaped plates
  - ~2-5 seconds instead of 30+
"""

import re
import cv2
import numpy as np
import pytesseract
import sys
import platform

# Auto-detect Tesseract path based on OS
if platform.system() == 'Windows':
    pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
elif platform.system() == 'Darwin':  # macOS
    pytesseract.pytesseract.tesseract_cmd = '/usr/local/bin/tesseract'
else:  # Linux
    pytesseract.pytesseract.tesseract_cmd = '/usr/bin/tesseract'

# ── Kenyan plate patterns ────────────────────────────────────────────
KENYAN_PATTERNS = [
    r'^K[A-Z]{2}\d{3}[A-Z]$',
    r'^K[A-Z]{3}\d{3}[A-Z]$',
    r'^GK[A-Z]?\d{3}[A-Z]?$',
    r'^CD\d{3}[A-Z]?$',
    r'^KA\d{4}$',
    r'^K[A-Z]{2}\d{3}$',
    r'^\d{2}C[A-Z]\d{3}[A-Z]$',
    r'^K[A-Z]{2,3}\d{2,4}[A-Z]?$',
]

TO_LETTER = {'0':'O','1':'I','2':'Z','5':'S','8':'B','6':'G','4':'A','3':'B','7':'T'}
TO_DIGIT = {'O':'0','Q':'0','D':'0','I':'1','l':'1','L':'1','Z':'2','S':'5','G':'6','B':'8','T':'7','A':'4'}
WHITELIST = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'


def is_valid_kenyan(text):
    clean = re.sub(r'[^A-Z0-9]', '', text.upper())
    return any(re.match(p, clean) for p in KENYAN_PATTERNS)


# ── Plate detection (max 3 candidates) ───────────────────────────────

def find_plate_regions(img, max_candidates=3):
    candidates = []
    h_img, w_img = img.shape[:2]
    img_area = h_img * w_img
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)

    yellow = cv2.bitwise_or(
        cv2.inRange(hsv, np.array([15, 70, 100]), np.array([45, 255, 255])),
        cv2.inRange(hsv, np.array([10, 40, 80]), np.array([50, 255, 255])),
    )
    white = cv2.inRange(hsv, np.array([0, 0, 180]), np.array([180, 60, 255]))

    for mask in [yellow, white]:
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (15, 5))
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5)))
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area < img_area * 0.005 or area > img_area * 0.9:
                continue
            x, y, w, h = cv2.boundingRect(cnt)
            if h == 0:
                continue
            aspect = w / h
            if 1.0 < aspect < 6.0 and w > 30 and h > 15:
                pad_x, pad_y = int(w * 0.03), int(h * 0.05)
                crop = img[max(0, y - pad_y):min(h_img, y + h + pad_y),
                           max(0, x - pad_x):min(w_img, x + w + pad_x)]
                if crop.shape[0] > 15 and crop.shape[1] > 15:
                    score = area / img_area
                    if 2.5 < aspect < 5.5:
                        score += 0.3
                    elif 1.2 < aspect < 2.8:
                        score += 0.2
                    candidates.append((crop, score, aspect))

    candidates.sort(key=lambda x: x[1], reverse=True)
    top = [(c[0], c[2]) for c in candidates[:max_candidates]]
    full_aspect = w_img / h_img if h_img > 0 else 1
    top.append((img, full_aspect))
    return top


# ── Enhanced Preprocessing for Kenyan Plates ────────────────────────────────

def preprocess_plate_for_ocr(plate_img):
    """Enhanced preprocessing specifically for Kenyan plates"""
    
    # Convert to grayscale if needed
    if len(plate_img.shape) == 3:
        gray = cv2.cvtColor(plate_img, cv2.COLOR_BGR2GRAY)
    else:
        gray = plate_img.copy()
    
    # Resize to improve OCR (Kenyan plates are often small)
    height, width = gray.shape
    if height < 50:
        scale = 80 / height
        new_width = int(width * scale)
        gray = cv2.resize(gray, (new_width, 80), interpolation=cv2.INTER_CUBIC)
    
    # Apply multiple preprocessing techniques
    processed_images = []
    
    # 1. Original grayscale
    processed_images.append(gray)
    
    # 2. CLAHE (Contrast Limited Adaptive Histogram Equalization)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
    clahe_img = clahe.apply(gray)
    processed_images.append(clahe_img)
    
    # 3. Bilateral filter + threshold
    bilateral = cv2.bilateralFilter(gray, 9, 75, 75)
    _, thresh = cv2.threshold(bilateral, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    processed_images.append(thresh)
    
    # 4. Adaptive threshold
    adaptive = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
                                     cv2.THRESH_BINARY, 11, 2)
    processed_images.append(adaptive)
    
    return processed_images


def preprocess(img):
    """Legacy preprocessing for backward compatibility"""
    if len(img.shape) == 3:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        has_colour = True
    else:
        gray = img.copy()
        has_colour = False

    scale = 120 / max(gray.shape[0], 1)
    if 0.1 < scale < 10:
        gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
        if has_colour:
            img = cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)

    results = []

    # 1: Adaptive
    g1 = cv2.bilateralFilter(gray, 9, 75, 75)
    g1 = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8)).apply(g1)
    results.append(cv2.adaptiveThreshold(g1, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 15, 4))

    # 2: Otsu
    g2 = cv2.GaussianBlur(gray, (5, 5), 0)
    _, b2 = cv2.threshold(g2, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    results.append(b2)

    # 3: Blue channel (yellow plates)
    if has_colour:
        _, b3 = cv2.threshold(img[:, :, 0], 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        results.append(b3)

    return results


# ── OCR (one call each) ──────────────────────────────────────────────

def ocr_fast(binary_img, psm=7):
    config = (
        f'--oem 3 --psm {psm} '
        f'-c tessedit_char_whitelist={WHITELIST} '
        f'-c load_system_dawg=0 -c load_freq_dawg=0'
    )
    try:
        data = pytesseract.image_to_data(binary_img, config=config, output_type=pytesseract.Output.DICT)
        parts, confs = [], []
        for i, c in enumerate(data["conf"]):
            c = int(c)
            if c > 0 and data["text"][i].strip():
                parts.append(data["text"][i].strip())
                confs.append(c)
        text = re.sub(r'[^A-Z0-9]', '', "".join(parts).upper())
        conf = sum(confs) / len(confs) if confs else 0
        return text, conf
    except Exception:
        return "", 0


def ocr_block(binary_img):
    config = (
        f'--oem 3 --psm 6 '
        f'-c tessedit_char_whitelist={WHITELIST} '
        f'-c load_system_dawg=0 -c load_freq_dawg=0'
    )
    try:
        raw = pytesseract.image_to_string(binary_img, config=config).strip()
        lines = [re.sub(r'[^A-Z0-9]', '', l.upper()) for l in raw.split('\n')]
        return ''.join(l for l in lines if len(l) >= 2)
    except Exception:
        return ""


def ocr_two_line(plate_img):
    h = plate_img.shape[0]
    mid = h // 2
    top, bottom = plate_img[:mid, :], plate_img[mid:, :]
    if top.shape[0] < 10 or bottom.shape[0] < 10:
        return ""
    top_bins = preprocess(top)
    bot_bins = preprocess(bottom)
    top_text, _ = ocr_fast(top_bins[0]) if top_bins else ("", 0)
    bot_text, _ = ocr_fast(bot_bins[0]) if bot_bins else ("", 0)
    return top_text + bot_text


# ── Plate fixing ─────────────────────────────────────────────────────

def fix_plate(raw_text):
    text = re.sub(r'[^A-Z0-9]', '', raw_text.upper())
    if len(text) < 4:
        return text, 5
    if is_valid_kenyan(text):
        return text, 95

    best, best_score = text, 20
    templates = {7: ["LLLDDDL"], 8: ["LLLLDDDL", "DDLLDDDL"], 6: ["LLLDDD"]}

    for length, tmpls in templates.items():
        if len(text) < length:
            continue
        for start in range(len(text) - length + 1):
            window = text[start:start + length]
            for tmpl in tmpls:
                fixed, score = _apply_template(window, tmpl)
                if is_valid_kenyan(fixed):
                    score += 40
                if fixed.startswith('K'):
                    score += 10
                if score > best_score:
                    best, best_score = fixed, score

    return best, min(best_score, 99)


def _apply_template(text, template):
    fixed, score = [], 100
    for ch, expect in zip(text, template):
        if expect == 'L':
            if ch.isalpha():
                fixed.append(ch)
            elif ch in TO_LETTER:
                fixed.append(TO_LETTER[ch]); score -= 3
            else:
                fixed.append(ch); score -= 10
        else:
            if ch.isdigit():
                fixed.append(ch)
            elif ch in TO_DIGIT:
                fixed.append(TO_DIGIT[ch]); score -= 3
            else:
                fixed.append(ch); score -= 10
    return ''.join(fixed), score


def format_plate(plate):
    clean = re.sub(r'[^A-Z0-9]', '', plate.upper())
    if len(clean) == 8:
        return f"{clean[:4]} {clean[4:]}"
    if len(clean) == 7:
        return f"{clean[:3]} {clean[3:]}"
    if len(clean) == 6:
        return f"{clean[:3]} {clean[3:]}"
    return clean


# =====================================================================
# MAIN — with early exit on valid Kenyan plate
# =====================================================================

def extract_plate_text(image_bytes: bytes) -> dict:
    """Enhanced plate extraction with better error handling"""
    try:
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            return _fail("Could not decode image.")
        
        # Try multiple plate regions
        candidates = find_plate_regions(img, max_candidates=3)
        all_results = []
        
        for crop, aspect in candidates:
            # Get multiple preprocessed versions
            preprocessed_images = preprocess_plate_for_ocr(crop)
            
            for processed in preprocessed_images:
                # Try different PSM modes
                for psm in [7, 8, 13]:  # 7=single line, 8=word, 13=raw line
                    try:
                        config = f'--oem 3 --psm {psm} -c tessedit_char_whitelist={WHITELIST}'
                        text = pytesseract.image_to_string(processed, config=config).strip()
                        if text:
                            cleaned = re.sub(r'[^A-Z0-9]', '', text.upper())
                            if len(cleaned) >= 4:
                                # Calculate confidence based on text length and pattern match
                                conf = 50
                                if is_valid_kenyan(cleaned):
                                    conf = 95
                                elif len(cleaned) >= 6:
                                    conf = 70
                                
                                all_results.append({"plate": cleaned, "score": conf, "raw": text, "conf": conf})
                                
                                # Early exit if we found a valid Kenyan plate
                                if is_valid_kenyan(cleaned) and conf > 80:
                                    return _success(cleaned, text, conf, conf)
                    except Exception as e:
                        print(f"OCR error: {e}")
                        continue
            
            # Legacy OCR methods for compatibility
            bins = preprocess(crop)
            for binary in bins:
                # Single-line OCR
                text, conf = ocr_fast(binary, psm=7)
                if text and len(text) >= 4:
                    fixed, score = fix_plate(text)
                    total = (score * 0.6) + (conf * 0.4)
                    all_results.append({"plate": fixed, "score": total, "raw": text, "conf": conf})
                    if is_valid_kenyan(fixed) and conf > 50:
                        return _success(fixed, text, conf, total)

                # Block OCR
                block_text = ocr_block(binary)
                if block_text and len(block_text) >= 4:
                    fixed_b, score_b = fix_plate(block_text)
                    total_b = score_b * 0.6
                    all_results.append({"plate": fixed_b, "score": total_b, "raw": block_text, "conf": 0})
                    if is_valid_kenyan(fixed_b):
                        return _success(fixed_b, block_text, 0, total_b)

            # Two-line only for square plates
            if aspect < 2.5:
                two_text = ocr_two_line(crop)
                if two_text and len(two_text) >= 4:
                    fixed_2, score_2 = fix_plate(two_text)
                    total_2 = (score_2 * 0.6) + 10
                    all_results.append({"plate": fixed_2, "score": total_2, "raw": two_text, "conf": 0})
                    if is_valid_kenyan(fixed_2):
                        return _success(fixed_2, two_text, 0, total_2)
        
        if not all_results:
            return _fail("No text detected. Try a clearer photo with better lighting.")
        
        all_results.sort(key=lambda x: x["score"], reverse=True)
        best = all_results[0]
        return _success(best["plate"], best["raw"], best.get("conf", 0), best["score"])

    except Exception as e:
        return _fail(f"Error: {str(e)}")


def _success(plate, raw, conf, score):
    clean = re.sub(r'[^A-Z0-9]', '', plate.upper())
    return {
        "raw_text": raw,
        "plate_number": clean,
        "formatted_plate": format_plate(clean),
        "confidence": round(min(score, 99), 1),
        "success": True,
        "error": None,
    }

def _fail(msg):
    return {
        "raw_text": "", "plate_number": None, "formatted_plate": None,
        "confidence": 0, "success": False, "error": msg,
    }


# =====================================================================
# PLATE MATCHING
# =====================================================================

def match_plate(plate_number: str) -> dict:
    from core.models import Vehicle, GuestPass
    from django.utils import timezone

    plate_clean = re.sub(r'[^A-Z0-9]', '', plate_number.upper())
    formatted = format_plate(plate_clean)
    now = timezone.now()

    for v in Vehicle.objects.select_related("owner").filter(is_active=True):
        if re.sub(r'[^A-Z0-9]', '', v.plate_number.upper()) == plate_clean:
            desc = ' '.join(filter(None, [v.colour, v.make, v.model]))
            return {
                "status": "approved",
                "vehicle": {
                    "id": v.id, "plate_number": v.plate_number,
                    "owner": v.owner.username, "house_number": v.owner.house_number,
                    "make": v.make, "model": v.model, "colour": v.colour,
                },
                "guest_pass": None,
                "message": f"APPROVED — Resident Vehicle\nOwner: {v.owner.username}\nHouse: {v.owner.house_number}\nVehicle: {desc or 'N/A'}",
            }

    for gp in GuestPass.objects.select_related("tenant").filter(
        status="approved", valid_from__lte=now, valid_until__gte=now
    ):
        if re.sub(r'[^A-Z0-9]', '', gp.guest_plate.upper()) == plate_clean:
            return {
                "status": "guest",
                "vehicle": None,
                "guest_pass": {
                    "id": gp.id, "guest_name": gp.guest_name,
                    "guest_plate": gp.guest_plate, "tenant": gp.tenant.username,
                    "house_number": gp.tenant.house_number,
                    "valid_until": gp.valid_until.isoformat(),
                },
                "message": f"GUEST PASS — Valid\nGuest: {gp.guest_name}\nVisiting: {gp.tenant.username} (House {gp.tenant.house_number})\nValid until: {gp.valid_until.strftime('%d %b %Y, %I:%M %p')}",
            }

    return {
        "status": "unknown", "vehicle": None, "guest_pass": None,
        "message": f"UNKNOWN VEHICLE\nPlate: {formatted}\nNot registered as resident or guest.\nDeny entry or contact tenant to create a guest pass.",
    }