from flask import Flask, request, jsonify
from flask_cors import CORS
from ultralytics import YOLO
from PIL import Image

import os
import subprocess
import cv2
import json
import numpy as np
import re
import mysql.connector

# =========================
# APP INIT
# =========================
app = Flask(__name__)
CORS(app)

# =========================
# DATABASE CONNECTION
# =========================
def get_db_connection():
    return mysql.connector.connect(
        host="127.0.0.1",   # use 127.0.0.1 instead of localhost
        user="root",
        password="root",    # change if needed
        database="user_db",
        auth_plugin="mysql_native_password",
        ssl_disabled=True,
        connection_timeout=10
    )

# =========================
# OBJECT DETECTION MODEL
# =========================
print("Loading YOLO Model...")
yolo_model = YOLO("yolov8m.pt")
print("YOLO Model Loaded")

# =========================
# FACE RECOGNITION SETUP
# =========================
FACES_FOLDER = "faces"
DETAILS_PATH = "details.json"
EMBEDDINGS_PATH = "embeddings.npy"
NAMES_PATH = "names.npy"

os.makedirs(FACES_FOLDER, exist_ok=True)

print("Loading Face Recognition Models...")

face_net = cv2.dnn.readNetFromCaffe(
    "models/deploy.prototxt",
    "models/res10_300x300_ssd_iter_140000.caffemodel"
)

embed_net = cv2.dnn.readNetFromTorch(
    "models/openface.nn4.small2.v1.t7"
)

print("Face Models Loaded Successfully.")

# =========================
# HOME
# =========================
@app.route("/")
def home():
    return "Unified AI Server Running 🚀"

# =========================
# OBJECT DETECTION
# =========================
@app.route("/detect", methods=["POST"])
def detect():
    if "image" not in request.files:
        return jsonify({"objects": []})

    try:
        file = request.files["image"]
        img = Image.open(file.stream).convert("RGB")

        results = yolo_model(img)
        objects = []

        for r in results:
            for box in r.boxes:
                cls = int(box.cls[0])
                name = yolo_model.names[cls]
                objects.append(name)

        return jsonify({"objects": list(set(objects))})

    except Exception as e:
        return jsonify({"objects": [], "error": str(e)})

# =========================
# FACE UPLOAD
# =========================
@app.route("/upload", methods=["POST"])
def upload():
    try:
        name = request.form.get("name", "").strip()
        name = re.sub(r'[^a-zA-Z0-9_ ]', '', name)

        files = request.files.getlist("images[]")

        if not name or not files:
            return jsonify({"status": "error", "message": "Missing data"})

        person_path = os.path.join(FACES_FOLDER, name)
        os.makedirs(person_path, exist_ok=True)

        for img in files:
            img.save(os.path.join(person_path, img.filename))

        details = {}
        if os.path.exists(DETAILS_PATH):
            with open(DETAILS_PATH, "r") as f:
                details = json.load(f)

        details[name] = {
            "relation": request.form.get("relation", "Unknown"),
            "nickname": request.form.get("nickname", "N/A")
        }

        with open(DETAILS_PATH, "w") as f:
            json.dump(details, f, indent=4)

        subprocess.Popen(["python", "encode_faces.py"])

        return jsonify({"status": "success", "message": "Uploaded"})

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)})

# =========================
# FACE RECOGNITION
# =========================
@app.route("/predict", methods=["POST"])
def predict():
    try:
        file = request.files.get("image")

        if not file:
            return jsonify({"status": "error", "message": "No image"})

        if not os.path.exists(EMBEDDINGS_PATH) or not os.path.exists(NAMES_PATH):
            return jsonify({"status": "error", "message": "Face data not trained yet"})

        embeddings = np.load(EMBEDDINGS_PATH, allow_pickle=True)
        names = np.load(NAMES_PATH, allow_pickle=True)

        image_bytes = file.read()
        img = cv2.imdecode(np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR)

        blob = cv2.dnn.blobFromImage(img, 1.0, (300, 300), (104, 177, 123))
        face_net.setInput(blob)
        detections = face_net.forward()

        confidence = detections[0, 0, 0, 2]

        if confidence < 0.6:
            return jsonify({"status": "success", "name": "Unknown"})

        h, w = img.shape[:2]
        box = (detections[0, 0, 0, 3:7] * np.array([w, h, w, h])).astype(int)

        startX, startY, endX, endY = box
        startX, startY = max(0, startX), max(0, startY)
        endX, endY = min(w, endX), min(h, endY)

        face = img[startY:endY, startX:endX]

        if face.size == 0:
            return jsonify({"status": "success", "name": "Unknown"})

        face_blob = cv2.dnn.blobFromImage(
            face, 1.0 / 255, (96, 96), (0, 0, 0), swapRB=True
        )

        embed_net.setInput(face_blob)
        vec = embed_net.forward().flatten()

        distances = np.linalg.norm(embeddings - vec, axis=1)
        idx = np.argmin(distances)

        name = str(names[idx]) if distances[idx] < 0.8 else "Unknown"

        return jsonify({"status": "success", "name": name})

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)})

# =========================
# REGISTER USER
# =========================
@app.route("/register_user", methods=["POST"])
def register_user():
    db = None
    cursor = None
    try:
        data = request.get_json()

        username = data.get("username", "").strip()
        email = data.get("email", "").strip().lower()
        password = data.get("password", "").strip()
        role = data.get("role", "patient").strip().lower()
        patient_email = data.get("patientEmail", "").strip().lower()

        if not username or not email or not password:
            return jsonify({"status": "error", "message": "All fields required"})

        if role == "caregiver" and not patient_email:
            return jsonify({"status": "error", "message": "Patient email required"})

        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        cursor.execute("SELECT * FROM users WHERE email=%s", (email,))
        if cursor.fetchone():
            return jsonify({"status": "error", "message": "User already exists"})

        patient_id = None

        if role == "caregiver":
            cursor.execute(
                "SELECT id FROM users WHERE email=%s AND LOWER(role)='patient'",
                (patient_email,)
            )
            patient = cursor.fetchone()

            if not patient:
                return jsonify({"status": "error", "message": "Patient not found"})

            patient_id = patient["id"]

        cursor.execute(
            "INSERT INTO users (username, email, password, role) VALUES (%s, %s, %s, %s)",
            (username, email, password, role)
        )
        db.commit()

        user_id = cursor.lastrowid

        if role == "caregiver":
            cursor.execute(
                "INSERT INTO caregiver_patient (caregiver_id, patient_id) VALUES (%s, %s)",
                (user_id, patient_id)
            )
            db.commit()

        return jsonify({
            "status": "success",
            "message": "User registered successfully"
        })

    except Exception as e:
        print("REGISTER ERROR:", e)
        return jsonify({"status": "error", "message": str(e)})

    finally:
        if cursor:
            cursor.close()
        if db:
            db.close()

# =========================
# LOGIN USER
# =========================
@app.route("/login_user", methods=["POST"])
def login_user():
    db = None
    cursor = None
    try:
        data = request.get_json()

        email = data.get("email", "").strip().lower()
        password = data.get("password", "").strip()

        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        cursor.execute("SELECT * FROM users WHERE email=%s", (email,))
        user = cursor.fetchone()

        if user and password == user["password"]:
            user_id = user["id"]
            role = user["role"]

            patient_id = None

            if role == "caregiver":
                cursor.execute(
                    "SELECT patient_id FROM caregiver_patient WHERE caregiver_id=%s",
                    (user_id,)
                )
                rel = cursor.fetchone()
                if rel:
                    patient_id = rel["patient_id"]

            elif role == "patient":
                patient_id = user_id  # ✅ important for patient login

            return jsonify({
                "status": "success",
                "user_id": user_id,
                "username": user["username"],
                "role": role,
                "patient_id": patient_id
            })

        return jsonify({"status": "error", "message": "Invalid credentials"})

    except Exception as e:
        print("LOGIN ERROR:", e)
        return jsonify({"status": "error", "message": str(e)})

    finally:
        if cursor:
            cursor.close()
        if db:
            db.close()

# =========================
# GET USER DETAILS
# =========================
@app.route("/get_user/<int:user_id>", methods=["GET"])
def get_user(user_id):
    db = None
    cursor = None
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        cursor.execute(
            "SELECT id, username, email, role FROM users WHERE id=%s",
            (user_id,)
        )
        user = cursor.fetchone()

        if not user:
            return jsonify({"status": "error", "message": "User not found"})

        patient_id = None

        if user["role"] == "caregiver":
            cursor.execute(
                "SELECT patient_id FROM caregiver_patient WHERE caregiver_id=%s",
                (user_id,)
            )
            rel = cursor.fetchone()
            if rel:
                patient_id = rel["patient_id"]
        else:
            patient_id = user["id"]

        return jsonify({
            "status": "success",
            "user": user,
            "username": user["username"],
            "patient_id": patient_id
        })

    except Exception as e:
        print("GET USER ERROR:", e)
        return jsonify({"status": "error", "message": str(e)})

    finally:
        if cursor:
            cursor.close()
        if db:
            db.close()

# =========================
# ADD MEDICINE
# =========================
@app.route("/add_medicine", methods=["POST"])
def add_medicine():
    db = None
    cursor = None
    try:
        data = request.get_json()

        caregiver_id = data.get("caregiver_id")
        patient_id = data.get("patient_id")
        name = data.get("name")
        notes = data.get("notes", "")
        priority = data.get("priority", "Low")
        repeat_flag = data.get("repeat", 0)
        time = data.get("time")
        image = data.get("image", "")

        if not caregiver_id or not patient_id or not name or not time:
            return jsonify({"status": "error", "message": "Missing data"})

        db = get_db_connection()
        cursor = db.cursor()

        cursor.execute(
            """INSERT INTO medicines 
            (caregiver_id, patient_id, name, notes, priority, repeat_flag, time, image, taken)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 0)""",
            (caregiver_id, patient_id, name, notes, priority, repeat_flag, time, image)
        )
        db.commit()

        return jsonify({"status": "success", "message": "Medicine added"})

    except Exception as e:
        print("ADD MED ERROR:", e)
        return jsonify({"status": "error", "message": str(e)})

    finally:
        if cursor:
            cursor.close()
        if db:
            db.close()

# =========================
# GET MEDICINES
# =========================
@app.route("/get_medicines/<int:patient_id>", methods=["GET"])
def get_medicines(patient_id):
    db = None
    cursor = None
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        cursor.execute(
            "SELECT * FROM medicines WHERE patient_id=%s ORDER BY id DESC",
            (patient_id,)
        )
        medicines = cursor.fetchall()

        return jsonify({
            "status": "success",
            "medicines": medicines
        })

    except Exception as e:
        print("GET MED ERROR:", e)
        return jsonify({"status": "error", "message": str(e)})

    finally:
        if cursor:
            cursor.close()
        if db:
            db.close()

# =========================
# MARK MEDICINE AS TAKEN
# =========================
@app.route("/mark_taken", methods=["POST"])
def mark_taken():
    db = None
    cursor = None
    try:
        data = request.get_json()
        med_id = data.get("id")

        if not med_id:
            return jsonify({"status": "error", "message": "Medicine ID required"})

        db = get_db_connection()
        cursor = db.cursor()

        cursor.execute(
            "UPDATE medicines SET taken=1 WHERE id=%s",
            (med_id,)
        )
        db.commit()

        return jsonify({"status": "success"})

    except Exception as e:
        print("MARK TAKEN ERROR:", e)
        return jsonify({"status": "error", "message": str(e)})

    finally:
        if cursor:
            cursor.close()
        if db:
            db.close()

# =========================
# MEDICINE HISTORY
# =========================
@app.route("/medicine_history/<int:patient_id>", methods=["GET"])
def medicine_history(patient_id):
    db = None
    cursor = None
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT id, name, time, taken, priority, repeat_flag
            FROM medicines
            WHERE patient_id = %s
            ORDER BY id DESC
        """, (patient_id,))

        rows = cursor.fetchall()

        return jsonify({
            "status": "success",
            "history": rows
        })

    except Exception as e:
        print("HISTORY ERROR:", e)
        return jsonify({
            "status": "error",
            "message": str(e)
        })

    finally:
        if cursor:
            cursor.close()
        if db:
            db.close()

# =========================
# OPTIONAL OLD HISTORY TABLE
# =========================
@app.route("/get_history/<int:patient_id>", methods=["GET"])
def get_history(patient_id):
    db = None
    cursor = None
    try:
        db = get_db_connection()
        cursor = db.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT id, medicine_name, taken_at, status
            FROM medicine_history
            WHERE patient_id = %s
            ORDER BY taken_at DESC
            """,
            (patient_id,)
        )

        history = cursor.fetchall()

        return jsonify({
            "status": "success",
            "history": history
        })

    except Exception as e:
        print("GET HISTORY ERROR:", e)
        return jsonify({
            "status": "error",
            "message": str(e)
        })

    finally:
        if cursor:
            cursor.close()
        if db:
            db.close()

# =========================
# RUN SERVER
# =========================
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)