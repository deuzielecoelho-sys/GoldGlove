from pymongo import MongoClient
from passlib.context import CryptContext
import os
from dotenv import load_dotenv

load_dotenv()

# MongoDB connection
MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")
client = MongoClient(MONGO_URL)
db = client["gold_glove_db"]
users_collection = db["users"]

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Create admin user
admin_email = "admin@goldglove.com"
admin_password = "admin123"

# Check if admin already exists
existing_admin = users_collection.find_one({"email": admin_email})

if existing_admin:
    # Update existing user to admin
    users_collection.update_one(
        {"email": admin_email},
        {"$set": {"role": "admin"}}
    )
    print(f"✅ Utilizador {admin_email} atualizado para ADMIN")
else:
    # Create new admin user
    admin_doc = {
        "nome": "Administrador",
        "email": admin_email,
        "password": pwd_context.hash(admin_password),
        "role": "admin"
    }
    users_collection.insert_one(admin_doc)
    print(f"✅ Administrador criado com sucesso!")

print(f"\n📧 Email: {admin_email}")
print(f"🔑 Password: {admin_password}")
print(f"\nUse estas credenciais para fazer login como administrador!")
