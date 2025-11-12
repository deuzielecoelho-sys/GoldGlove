#!/usr/bin/env python3
"""
Gold Glove Backend API Testing
Tests all the new backend adjustments as requested
"""

import requests
import json
import sys
from datetime import datetime

# Get backend URL from environment
BACKEND_URL = "https://training-reserve-1.preview.emergentagent.com/api"

class GoldGloveAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.admin_token = None
        self.student_token = None
        self.student_id = None
        self.booking_id = None
        self.first_class_id = None
        
    def log(self, message, status="INFO"):
        timestamp = datetime.now().strftime("%H:%M:%S")
        print(f"[{timestamp}] {status}: {message}")
        
    def test_health_check(self):
        """Test if the API is running"""
        try:
            response = requests.get(f"{self.base_url}/health", timeout=10)
            if response.status_code == 200:
                self.log("✅ Health check passed - API is running")
                return True
            else:
                self.log(f"❌ Health check failed - Status: {response.status_code}", "ERROR")
                return False
        except Exception as e:
            self.log(f"❌ Health check failed - Error: {str(e)}", "ERROR")
            return False
    
    def test_admin_login(self):
        """Test 1: Admin login with admin@goldglove.com / admin123"""
        self.log("Testing admin login...")
        
        try:
            payload = {
                "email": "admin@goldglove.com",
                "password": "admin123"
            }
            
            response = requests.post(f"{self.base_url}/auth/login", json=payload, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.admin_token = data["token"]
                    user_role = data["user"].get("role", "")
                    if user_role == "admin":
                        self.log("✅ Admin login successful - Token received and role verified")
                        return True
                    else:
                        self.log(f"❌ Admin login failed - Wrong role: {user_role}", "ERROR")
                        return False
                else:
                    self.log("❌ Admin login failed - Missing token or user data", "ERROR")
                    return False
            else:
                self.log(f"❌ Admin login failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Admin login failed - Error: {str(e)}", "ERROR")
            return False
    
    def test_admin_register_student(self):
        """Test 2: Admin registers student Pedro Aluno"""
        self.log("Testing admin student registration...")
        
        if not self.admin_token:
            self.log("❌ Cannot test student registration - No admin token", "ERROR")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            payload = {
                "nome": "Pedro Aluno",
                "email": "pedro@test.com",
                "password": "senha123"
            }
            
            response = requests.post(f"{self.base_url}/admin/register-student", 
                                   json=payload, headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "user" in data and data["user"].get("nome") == "Pedro Aluno":
                    self.student_id = data["user"]["id"]
                    self.log("✅ Student registration successful - Pedro Aluno created")
                    return True
                else:
                    self.log("❌ Student registration failed - Invalid response data", "ERROR")
                    return False
            else:
                self.log(f"❌ Student registration failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Student registration failed - Error: {str(e)}", "ERROR")
            return False
    
    def test_student_login(self):
        """Test 3: Student login with pedro@test.com / senha123"""
        self.log("Testing student login...")
        
        try:
            payload = {
                "email": "pedro@test.com",
                "password": "senha123"
            }
            
            response = requests.post(f"{self.base_url}/auth/login", json=payload, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.student_token = data["token"]
                    user_role = data["user"].get("role", "")
                    user_name = data["user"].get("nome", "")
                    if user_name == "Pedro Aluno":
                        self.log("✅ Student login successful - Pedro can login after admin registration")
                        return True
                    else:
                        self.log(f"❌ Student login failed - Wrong user: {user_name}", "ERROR")
                        return False
                else:
                    self.log("❌ Student login failed - Missing token or user data", "ERROR")
                    return False
            else:
                self.log(f"❌ Student login failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Student login failed - Error: {str(e)}", "ERROR")
            return False
    
    def get_first_class_id(self):
        """Get the first available class ID for booking"""
        if not self.student_token:
            return None
            
        try:
            headers = {"Authorization": f"Bearer {self.student_token}"}
            response = requests.get(f"{self.base_url}/classes", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                # Find first class from any day
                for day, classes in data.items():
                    if classes and len(classes) > 0:
                        # Find a class with available spots
                        for class_item in classes:
                            if class_item.get("vagas_disponiveis", 0) > 0:
                                self.first_class_id = class_item["_id"]
                                self.log(f"Found available class: {class_item['nome']} on {day} at {class_item['hora']}")
                                return self.first_class_id
                
                # If no available spots, just take the first class
                for day, classes in data.items():
                    if classes and len(classes) > 0:
                        self.first_class_id = classes[0]["_id"]
                        self.log(f"Using first class (may be full): {classes[0]['nome']} on {day}")
                        return self.first_class_id
                        
            return None
        except Exception as e:
            self.log(f"Error getting class ID: {str(e)}", "ERROR")
            return None
    
    def test_student_book_class(self):
        """Test 4: Student books a class"""
        self.log("Testing student class booking...")
        
        if not self.student_token:
            self.log("❌ Cannot test booking - No student token", "ERROR")
            return False
        
        # Get first class ID
        class_id = self.get_first_class_id()
        if not class_id:
            self.log("❌ Cannot test booking - No class ID found", "ERROR")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.student_token}"}
            payload = {"class_id": class_id}
            
            response = requests.post(f"{self.base_url}/bookings", 
                                   json=payload, headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data:
                    self.booking_id = data["id"]
                    self.log("✅ Class booking successful - Pedro booked a class")
                    return True
                else:
                    self.log("❌ Class booking failed - No booking ID returned", "ERROR")
                    return False
            else:
                self.log(f"❌ Class booking failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Class booking failed - Error: {str(e)}", "ERROR")
            return False
    
    def test_admin_view_bookings(self):
        """Test 5: Admin views all bookings"""
        self.log("Testing admin view all bookings...")
        
        if not self.admin_token:
            self.log("❌ Cannot test admin bookings view - No admin token", "ERROR")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            response = requests.get(f"{self.base_url}/admin/bookings", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    # Look for Pedro's booking
                    pedro_booking = None
                    for booking in data:
                        if booking.get("user_nome") == "Pedro Aluno":
                            pedro_booking = booking
                            self.booking_id = booking["_id"]  # Update booking ID for deletion test
                            break
                    
                    if pedro_booking:
                        self.log("✅ Admin can view all bookings - Pedro's booking found")
                        return True
                    else:
                        self.log("❌ Admin bookings view failed - Pedro's booking not found", "ERROR")
                        return False
                else:
                    self.log("❌ Admin bookings view failed - Invalid response format", "ERROR")
                    return False
            else:
                self.log(f"❌ Admin bookings view failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Admin bookings view failed - Error: {str(e)}", "ERROR")
            return False
    
    def test_admin_delete_booking(self):
        """Test 6: Admin deletes booking"""
        self.log("Testing admin delete booking...")
        
        if not self.admin_token:
            self.log("❌ Cannot test booking deletion - No admin token", "ERROR")
            return False
            
        if not self.booking_id:
            self.log("❌ Cannot test booking deletion - No booking ID", "ERROR")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            response = requests.delete(f"{self.base_url}/admin/bookings/{self.booking_id}", 
                                     headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "excluída" in data["message"]:
                    self.log("✅ Admin booking deletion successful - Pedro's booking deleted")
                    return True
                else:
                    self.log("❌ Admin booking deletion failed - Invalid response", "ERROR")
                    return False
            else:
                self.log(f"❌ Admin booking deletion failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Admin booking deletion failed - Error: {str(e)}", "ERROR")
            return False
    
    def test_settings_endpoint(self):
        """Test 7: Check settings endpoint"""
        self.log("Testing settings endpoint...")
        
        try:
            response = requests.get(f"{self.base_url}/settings", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["gym_name", "address", "whatsapp", "instagram"]
                
                if all(field in data for field in required_fields):
                    gym_name = data.get("gym_name", "")
                    if "Gold Glove" in gym_name:
                        self.log("✅ Settings endpoint working - Gym configurations accessible")
                        return True
                    else:
                        self.log(f"❌ Settings endpoint failed - Wrong gym name: {gym_name}", "ERROR")
                        return False
                else:
                    self.log("❌ Settings endpoint failed - Missing required fields", "ERROR")
                    return False
            else:
                self.log(f"❌ Settings endpoint failed - Status: {response.status_code}, Response: {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Settings endpoint failed - Error: {str(e)}", "ERROR")
            return False
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        self.log("=== Starting Gold Glove Backend Tests ===")
        self.log(f"Backend URL: {self.base_url}")
        
        tests = [
            ("Health Check", self.test_health_check),
            ("Admin Login", self.test_admin_login),
            ("Admin Register Student", self.test_admin_register_student),
            ("Student Login", self.test_student_login),
            ("Student Book Class", self.test_student_book_class),
            ("Admin View Bookings", self.test_admin_view_bookings),
            ("Admin Delete Booking", self.test_admin_delete_booking),
            ("Settings Endpoint", self.test_settings_endpoint)
        ]
        
        results = {}
        
        for test_name, test_func in tests:
            self.log(f"\n--- Running: {test_name} ---")
            try:
                results[test_name] = test_func()
            except Exception as e:
                self.log(f"❌ {test_name} crashed - Error: {str(e)}", "ERROR")
                results[test_name] = False
        
        # Summary
        self.log("\n=== TEST RESULTS SUMMARY ===")
        passed = 0
        total = len(tests)
        
        for test_name, result in results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            self.log(f"{status}: {test_name}")
            if result:
                passed += 1
        
        self.log(f"\nOverall: {passed}/{total} tests passed")
        
        if passed == total:
            self.log("🎉 ALL TESTS PASSED - Gold Glove backend is working correctly!")
            return True
        else:
            self.log("⚠️  SOME TESTS FAILED - Check errors above")
            return False

if __name__ == "__main__":
    tester = GoldGloveAPITester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All tests passed!")
        sys.exit(0)
    else:
        print("\n⚠️  Some tests failed!")
        sys.exit(1)