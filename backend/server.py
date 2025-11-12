from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from pymongo import MongoClient
from bson import ObjectId
from datetime import datetime, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional, List
import os
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
client = MongoClient(MONGO_URL)
db = client["gold_glove_db"]

# Collections
users_collection = db["users"]
classes_collection = db["classes"]
bookings_collection = db["bookings"]
contacts_collection = db["contacts"]
settings_collection = db["settings"]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = "gold-glove-secret-key-2025"
ALGORITHM = "HS256"
security = HTTPBearer()

# Models
class UserRegister(BaseModel):
    nome: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class BookingCreate(BaseModel):
    class_id: str

class ContactForm(BaseModel):
    nome: str
    email: EmailStr
    mensagem: str

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=30)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Token inválido")
        user = users_collection.find_one({"_id": ObjectId(user_id)})
        if user is None:
            raise HTTPException(status_code=401, detail="Utilizador não encontrado")
        user["_id"] = str(user["_id"])
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Token inválido")

# Initialize settings and classes on startup
@app.on_event("startup")
async def startup_event():
    # Initialize default settings
    if settings_collection.count_documents({}) == 0:
        default_settings = {
            "gym_name": "Gold Glove",
            "address": "Rua do Ginásio, 123\n1000-000 Lisboa\nPortugal",
            "whatsapp": "+351912345678",
            "instagram": "goldglove",
            "primary_color": "#FFD700",
            "background_color": "#000000",
            "description": "Ginásio de Boxe e Kickboxing"
        }
        settings_collection.insert_one(default_settings)
        print("✅ Configurações inicializadas com sucesso!")
    
    # Check if classes already exist
    if classes_collection.count_documents({}) == 0:
        classes_data = [
            # Segunda-feira
            {"nome": "Kickboxing", "dia_semana": "Segunda", "hora": "11:00", "limite": 20, "tipo": "Kickboxing"},
            {"nome": "FC30", "dia_semana": "Segunda", "hora": "12:00", "limite": 9, "tipo": "FC30"},
            {"nome": "Boxe", "dia_semana": "Segunda", "hora": "12:30", "limite": 20, "tipo": "Boxe"},
            {"nome": "FC30", "dia_semana": "Segunda", "hora": "17:30", "limite": 9, "tipo": "FC30"},
            {"nome": "Kickboxing", "dia_semana": "Segunda", "hora": "18:00", "limite": 20, "tipo": "Kickboxing"},
            {"nome": "Boxe", "dia_semana": "Segunda", "hora": "19:00", "limite": 20, "tipo": "Boxe"},
            {"nome": "Boxe", "dia_semana": "Segunda", "hora": "20:00", "limite": 20, "tipo": "Boxe"},
            # Terça-feira
            {"nome": "FC30", "dia_semana": "Terça", "hora": "10:30", "limite": 9, "tipo": "FC30"},
            {"nome": "Boxe", "dia_semana": "Terça", "hora": "11:00", "limite": 20, "tipo": "Boxe"},
            {"nome": "Boxe", "dia_semana": "Terça", "hora": "12:30", "limite": 20, "tipo": "Boxe"},
            {"nome": "Boxe", "dia_semana": "Terça", "hora": "18:00", "limite": 20, "tipo": "Boxe"},
            {"nome": "Kickboxing", "dia_semana": "Terça", "hora": "19:00", "limite": 20, "tipo": "Kickboxing"},
            # Quarta-feira
            {"nome": "FC30", "dia_semana": "Quarta", "hora": "10:30", "limite": 9, "tipo": "FC30"},
            {"nome": "Kickboxing", "dia_semana": "Quarta", "hora": "11:00", "limite": 20, "tipo": "Kickboxing"},
            {"nome": "FC30", "dia_semana": "Quarta", "hora": "12:00", "limite": 9, "tipo": "FC30"},
            {"nome": "Boxe", "dia_semana": "Quarta", "hora": "12:30", "limite": 20, "tipo": "Boxe"},
            {"nome": "FC30", "dia_semana": "Quarta", "hora": "17:30", "limite": 9, "tipo": "FC30"},
            {"nome": "Kickboxing", "dia_semana": "Quarta", "hora": "18:00", "limite": 20, "tipo": "Kickboxing"},
            {"nome": "Boxe", "dia_semana": "Quarta", "hora": "19:00", "limite": 20, "tipo": "Boxe"},
            {"nome": "Boxe", "dia_semana": "Quarta", "hora": "20:00", "limite": 20, "tipo": "Boxe"},
            # Quinta-feira
            {"nome": "FC30", "dia_semana": "Quinta", "hora": "10:30", "limite": 9, "tipo": "FC30"},
            {"nome": "Boxe", "dia_semana": "Quinta", "hora": "11:00", "limite": 20, "tipo": "Boxe"},
            {"nome": "Kickboxing", "dia_semana": "Quinta", "hora": "12:30", "limite": 20, "tipo": "Kickboxing"},
            {"nome": "Boxe", "dia_semana": "Quinta", "hora": "18:00", "limite": 20, "tipo": "Boxe"},
            {"nome": "Kickboxing", "dia_semana": "Quinta", "hora": "19:00", "limite": 20, "tipo": "Kickboxing"},
            # Sexta-feira
            {"nome": "FC30", "dia_semana": "Sexta", "hora": "10:30", "limite": 9, "tipo": "FC30"},
            {"nome": "Kickboxing", "dia_semana": "Sexta", "hora": "11:00", "limite": 20, "tipo": "Kickboxing"},
            {"nome": "FC30", "dia_semana": "Sexta", "hora": "12:00", "limite": 9, "tipo": "FC30"},
            {"nome": "Boxe", "dia_semana": "Sexta", "hora": "12:30", "limite": 20, "tipo": "Boxe"},
            {"nome": "FC30", "dia_semana": "Sexta", "hora": "17:30", "limite": 9, "tipo": "FC30"},
            {"nome": "Kickboxing", "dia_semana": "Sexta", "hora": "18:00", "limite": 20, "tipo": "Kickboxing"},
            # Sábado
            {"nome": "Boxe", "dia_semana": "Sábado", "hora": "11:00", "limite": 20, "tipo": "Boxe"},
            {"nome": "Kickboxing", "dia_semana": "Sábado", "hora": "12:00", "limite": 20, "tipo": "Kickboxing"},
            {"nome": "Sparring", "dia_semana": "Sábado", "hora": "13:00", "limite": 8, "tipo": "Sparring"},
        ]
        classes_collection.insert_many(classes_data)
        print("✅ Classes inicializadas com sucesso!")

# Routes
@app.get("/api/health")
async def health_check():
    return {"status": "ok", "app": "Gold Glove"}

@app.post("/api/admin/register-student")
async def register_student(user: UserRegister, current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    # Check if user exists
    if users_collection.find_one({"email": user.email}):
        raise HTTPException(status_code=400, detail="Email já registado")
    
    # Create user
    user_doc = {
        "nome": user.nome,
        "email": user.email,
        "password": hash_password(user.password),
        "role": "aluno",
        "created_at": datetime.utcnow()
    }
    result = users_collection.insert_one(user_doc)
    
    return {
        "message": "Aluno cadastrado com sucesso!",
        "user": {
            "id": str(result.inserted_id),
            "nome": user.nome,
            "email": user.email,
            "role": "aluno"
        }
    }

@app.post("/api/auth/login")
async def login(user: UserLogin):
    # Find user
    user_doc = users_collection.find_one({"email": user.email})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Email ou password incorretos")
    
    # Verify password
    if not verify_password(user.password, user_doc["password"]):
        raise HTTPException(status_code=401, detail="Email ou password incorretos")
    
    # Create token
    token = create_access_token({"sub": str(user_doc["_id"])})
    
    return {
        "token": token,
        "user": {
            "id": str(user_doc["_id"]),
            "nome": user_doc["nome"],
            "email": user_doc["email"],
            "role": user_doc.get("role", "aluno")
        }
    }

@app.get("/api/classes")
async def get_classes(current_user: dict = Depends(get_current_user)):
    classes = list(classes_collection.find())
    
    # Calculate available spots for each class
    for class_item in classes:
        class_id = str(class_item["_id"])
        booked_count = bookings_collection.count_documents({"class_id": class_id})
        class_item["_id"] = class_id
        class_item["vagas_disponiveis"] = class_item["limite"] - booked_count
        class_item["reservado"] = bookings_collection.find_one({
            "class_id": class_id,
            "user_id": current_user["_id"]
        }) is not None
    
    # Group by day
    days_order = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]
    grouped = {day: [] for day in days_order}
    
    for class_item in classes:
        day = class_item["dia_semana"]
        if day in grouped:
            grouped[day].append(class_item)
    
    # Sort classes by time within each day
    for day in grouped:
        grouped[day].sort(key=lambda x: x["hora"])
    
    return grouped

@app.post("/api/bookings")
async def create_booking(booking: BookingCreate, current_user: dict = Depends(get_current_user)):
    # Check if class exists
    class_doc = classes_collection.find_one({"_id": ObjectId(booking.class_id)})
    if not class_doc:
        raise HTTPException(status_code=404, detail="Aula não encontrada")
    
    # Check if already booked
    existing_booking = bookings_collection.find_one({
        "class_id": booking.class_id,
        "user_id": current_user["_id"]
    })
    if existing_booking:
        raise HTTPException(status_code=400, detail="Já tem uma reserva para esta aula")
    
    # Check available spots
    booked_count = bookings_collection.count_documents({"class_id": booking.class_id})
    if booked_count >= class_doc["limite"]:
        raise HTTPException(status_code=400, detail="Aula cheia - sem vagas disponíveis")
    
    # Create booking
    booking_doc = {
        "user_id": current_user["_id"],
        "class_id": booking.class_id,
        "user_nome": current_user["nome"],
        "user_email": current_user["email"],
        "class_nome": class_doc["nome"],
        "class_dia": class_doc["dia_semana"],
        "class_hora": class_doc["hora"],
        "created_at": datetime.utcnow()
    }
    result = bookings_collection.insert_one(booking_doc)
    
    return {
        "id": str(result.inserted_id),
        "message": "Reserva criada com sucesso!"
    }

@app.delete("/api/bookings/{class_id}")
async def cancel_booking(class_id: str, current_user: dict = Depends(get_current_user)):
    # Find and delete booking
    result = bookings_collection.delete_one({
        "class_id": class_id,
        "user_id": current_user["_id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Reserva não encontrada")
    
    return {"message": "Reserva cancelada com sucesso!"}

@app.get("/api/bookings/my")
async def get_my_bookings(current_user: dict = Depends(get_current_user)):
    bookings = list(bookings_collection.find({"user_id": current_user["_id"]}))
    
    for booking in bookings:
        booking["_id"] = str(booking["_id"])
    
    # Sort by day and time
    days_order = {"Segunda": 1, "Terça": 2, "Quarta": 3, "Quinta": 4, "Sexta": 5, "Sábado": 6}
    bookings.sort(key=lambda x: (days_order.get(x["class_dia"], 7), x["class_hora"]))
    
    return bookings

@app.get("/api/admin/bookings")
async def get_all_bookings(current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    bookings = list(bookings_collection.find())
    
    for booking in bookings:
        booking["_id"] = str(booking["_id"])
    
    return bookings

@app.delete("/api/admin/bookings/{booking_id}")
async def delete_booking_by_admin(booking_id: str, current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    result = bookings_collection.delete_one({"_id": ObjectId(booking_id)})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Reserva não encontrada")
    
    return {"message": "Reserva excluída com sucesso!"}

@app.post("/api/contact")
async def submit_contact(contact: ContactForm):
    contact_doc = {
        "nome": contact.nome,
        "email": contact.email,
        "mensagem": contact.mensagem,
        "created_at": datetime.utcnow()
    }
    result = contacts_collection.insert_one(contact_doc)
    
    return {
        "message": "Mensagem enviada com sucesso! Entraremos em contacto em breve."
    }

@app.get("/api/admin/contacts")
async def get_contacts(current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    contacts = list(contacts_collection.find().sort("created_at", -1))
    
    for contact in contacts:
        contact["_id"] = str(contact["_id"])
    
    return contacts

# Admin - Manage Classes
class ClassCreate(BaseModel):
    nome: str
    dia_semana: str
    hora: str
    limite: int
    tipo: str

class ClassUpdate(BaseModel):
    nome: Optional[str] = None
    dia_semana: Optional[str] = None
    hora: Optional[str] = None
    limite: Optional[int] = None
    tipo: Optional[str] = None

@app.post("/api/admin/classes")
async def create_class(class_data: ClassCreate, current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    class_doc = {
        "nome": class_data.nome,
        "dia_semana": class_data.dia_semana,
        "hora": class_data.hora,
        "limite": class_data.limite,
        "tipo": class_data.tipo
    }
    result = classes_collection.insert_one(class_doc)
    
    return {
        "id": str(result.inserted_id),
        "message": "Aula criada com sucesso!"
    }

@app.put("/api/admin/classes/{class_id}")
async def update_class(class_id: str, class_data: ClassUpdate, current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    # Build update dict
    update_data = {}
    if class_data.nome is not None:
        update_data["nome"] = class_data.nome
    if class_data.dia_semana is not None:
        update_data["dia_semana"] = class_data.dia_semana
    if class_data.hora is not None:
        update_data["hora"] = class_data.hora
    if class_data.limite is not None:
        update_data["limite"] = class_data.limite
    if class_data.tipo is not None:
        update_data["tipo"] = class_data.tipo
    
    if not update_data:
        raise HTTPException(status_code=400, detail="Nenhum dado para atualizar")
    
    result = classes_collection.update_one(
        {"_id": ObjectId(class_id)},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Aula não encontrada")
    
    return {"message": "Aula atualizada com sucesso!"}

@app.delete("/api/admin/classes/{class_id}")
async def delete_class(class_id: str, current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    # Delete all bookings for this class first
    bookings_collection.delete_many({"class_id": class_id})
    
    # Delete the class
    result = classes_collection.delete_one({"_id": ObjectId(class_id)})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Aula não encontrada")
    
    return {"message": "Aula excluída com sucesso!"}

# Settings Management
class SettingsUpdate(BaseModel):
    gym_name: Optional[str] = None
    address: Optional[str] = None
    whatsapp: Optional[str] = None
    instagram: Optional[str] = None
    primary_color: Optional[str] = None
    background_color: Optional[str] = None
    description: Optional[str] = None

@app.get("/api/settings")
async def get_settings():
    settings = settings_collection.find_one()
    if not settings:
        # Return defaults if not found
        return {
            "gym_name": "Gold Glove",
            "address": "Rua do Ginásio, 123\n1000-000 Lisboa\nPortugal",
            "whatsapp": "+351912345678",
            "instagram": "goldglove",
            "primary_color": "#FFD700",
            "background_color": "#000000",
            "description": "Ginásio de Boxe e Kickboxing"
        }
    settings["_id"] = str(settings["_id"])
    return settings

@app.put("/api/admin/settings")
async def update_settings(settings_data: SettingsUpdate, current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    # Build update dict
    update_data = {}
    if settings_data.gym_name is not None:
        update_data["gym_name"] = settings_data.gym_name
    if settings_data.address is not None:
        update_data["address"] = settings_data.address
    if settings_data.whatsapp is not None:
        update_data["whatsapp"] = settings_data.whatsapp
    if settings_data.instagram is not None:
        update_data["instagram"] = settings_data.instagram
    if settings_data.primary_color is not None:
        update_data["primary_color"] = settings_data.primary_color
    if settings_data.background_color is not None:
        update_data["background_color"] = settings_data.background_color
    if settings_data.description is not None:
        update_data["description"] = settings_data.description
    
    if not update_data:
        raise HTTPException(status_code=400, detail="Nenhum dado para atualizar")
    
    # Update or insert settings
    settings = settings_collection.find_one()
    if settings:
        settings_collection.update_one(
            {"_id": settings["_id"]},
            {"$set": update_data}
        )
    else:
        settings_collection.insert_one(update_data)
    
    return {"message": "Configurações atualizadas com sucesso!"}

# User Management
@app.get("/api/admin/students")
async def get_students(current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    students = list(users_collection.find({"role": "aluno"}))
    
    for student in students:
        student["_id"] = str(student["_id"])
        # Remove password from response
        student.pop("password", None)
    
    return students

@app.delete("/api/admin/students/{student_id}")
async def delete_student(student_id: str, current_user: dict = Depends(get_current_user)):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Acesso negado - apenas administradores")
    
    # Delete all bookings from this student
    bookings_collection.delete_many({"user_id": student_id})
    
    # Delete the student
    result = users_collection.delete_one({"_id": ObjectId(student_id), "role": "aluno"})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Aluno não encontrado")
    
    return {"message": "Aluno excluído com sucesso!"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)