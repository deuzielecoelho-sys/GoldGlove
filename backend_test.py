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
        
    def log_test(self, test_name: str, success: bool, message: str, details: Any = None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "details": details
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        if details and not success:
            print(f"   Details: {details}")
    
    def test_user_registration(self):
        """Test 1: Register a student user"""
        print("\n=== Test 1: User Registration ===")
        
        url = f"{BACKEND_URL}/auth/register"
        payload = {
            "nome": "João Silva",
            "email": "joao@test.com", 
            "password": "senha123"
        }
        
        try:
            response = requests.post(url, json=payload)
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.token = data["token"]
                    self.user_data = data["user"]
                    self.log_test("User Registration", True, 
                                f"User registered successfully. Token received. User ID: {data['user']['id']}")
                else:
                    self.log_test("User Registration", False, 
                                "Response missing token or user data", data)
            else:
                # User might already exist, try to continue with login
                if response.status_code == 400 and "já registado" in response.text:
                    self.log_test("User Registration", True, 
                                "User already exists (expected), will proceed with login")
                else:
                    self.log_test("User Registration", False, 
                                f"HTTP {response.status_code}", response.text)
                    
        except Exception as e:
            self.log_test("User Registration", False, f"Request failed: {str(e)}")
    
    def test_user_login(self):
        """Test 2: User login"""
        print("\n=== Test 2: User Login ===")
        
        url = f"{BACKEND_URL}/auth/login"
        payload = {
            "email": "joao@test.com",
            "password": "senha123"
        }
        
        try:
            response = requests.post(url, json=payload)
            
            if response.status_code == 200:
                data = response.json()
                if "token" in data and "user" in data:
                    self.token = data["token"]
                    self.user_data = data["user"]
                    self.log_test("User Login", True, 
                                f"Login successful. Token received. User: {data['user']['nome']}")
                else:
                    self.log_test("User Login", False, 
                                "Response missing token or user data", data)
            else:
                self.log_test("User Login", False, 
                            f"HTTP {response.status_code}", response.text)
                    
        except Exception as e:
            self.log_test("User Login", False, f"Request failed: {str(e)}")
    
    def test_list_classes(self):
        """Test 3: List all classes"""
        print("\n=== Test 3: List Classes ===")
        
        if not self.token:
            self.log_test("List Classes", False, "No authentication token available")
            return
            
        url = f"{BACKEND_URL}/classes"
        headers = {"Authorization": f"Bearer {self.token}"}
        
        try:
            response = requests.get(url, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                
                # Check if data is grouped by days
                expected_days = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]
                days_found = list(data.keys())
                
                if all(day in days_found for day in expected_days):
                    # Check structure of first class
                    total_classes = sum(len(classes) for classes in data.values())
                    
                    if total_classes > 0:
                        # Get first class for booking test
                        for day_classes in data.values():
                            if day_classes:
                                first_class = day_classes[0]
                                self.first_class_id = first_class.get("_id")
                                
                                # Verify class structure
                                required_fields = ["nome", "hora", "limite", "vagas_disponiveis", "reservado"]
                                if all(field in first_class for field in required_fields):
                                    self.log_test("List Classes", True, 
                                                f"Classes retrieved successfully. Total: {total_classes} classes. "
                                                f"First class: {first_class['nome']} at {first_class['hora']} "
                                                f"({first_class['vagas_disponiveis']}/{first_class['limite']} available)")
                                else:
                                    missing = [f for f in required_fields if f not in first_class]
                                    self.log_test("List Classes", False, 
                                                f"Class missing required fields: {missing}", first_class)
                                break
                    else:
                        self.log_test("List Classes", False, "No classes found in response")
                else:
                    self.log_test("List Classes", False, 
                                f"Expected days not found. Got: {days_found}")
            else:
                self.log_test("List Classes", False, 
                            f"HTTP {response.status_code}", response.text)
                    
        except Exception as e:
            self.log_test("List Classes", False, f"Request failed: {str(e)}")
    
    def test_create_booking(self):
        """Test 4: Create a booking"""
        print("\n=== Test 4: Create Booking ===")
        
        if not self.token:
            self.log_test("Create Booking", False, "No authentication token available")
            return
            
        if not self.first_class_id:
            self.log_test("Create Booking", False, "No class ID available for booking")
            return
            
        url = f"{BACKEND_URL}/bookings"
        headers = {"Authorization": f"Bearer {self.token}"}
        payload = {"class_id": self.first_class_id}
        
        try:
            response = requests.post(url, json=payload, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "sucesso" in data["message"]:
                    self.log_test("Create Booking", True, 
                                f"Booking created successfully. ID: {data.get('id', 'N/A')}")
                else:
                    self.log_test("Create Booking", False, 
                                "Unexpected response format", data)
            else:
                # Check if already booked
                if response.status_code == 400 and "já tem uma reserva" in response.text:
                    self.log_test("Create Booking", True, 
                                "Booking already exists (expected behavior)")
                else:
                    self.log_test("Create Booking", False, 
                                f"HTTP {response.status_code}", response.text)
                    
        except Exception as e:
            self.log_test("Create Booking", False, f"Request failed: {str(e)}")
    
    def test_verify_booking_status(self):
        """Test 5: Verify class shows as booked"""
        print("\n=== Test 5: Verify Booking Status ===")
        
        if not self.token:
            self.log_test("Verify Booking Status", False, "No authentication token available")
            return
            
        url = f"{BACKEND_URL}/classes"
        headers = {"Authorization": f"Bearer {self.token}"}
        
        try:
            response = requests.get(url, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                
                # Find the booked class
                booked_class = None
                for day_classes in data.values():
                    for class_item in day_classes:
                        if class_item.get("_id") == self.first_class_id:
                            booked_class = class_item
                            break
                    if booked_class:
                        break
                
                if booked_class:
                    is_reserved = booked_class.get("reservado", False)
                    available_spots = booked_class.get("vagas_disponiveis", 0)
                    
                    if is_reserved:
                        self.log_test("Verify Booking Status", True, 
                                    f"Class correctly marked as reserved. Available spots: {available_spots}")
                    else:
                        self.log_test("Verify Booking Status", False, 
                                    f"Class not marked as reserved. Available spots: {available_spots}")
                else:
                    self.log_test("Verify Booking Status", False, 
                                "Could not find the booked class in response")
            else:
                self.log_test("Verify Booking Status", False, 
                            f"HTTP {response.status_code}", response.text)
                    
        except Exception as e:
            self.log_test("Verify Booking Status", False, f"Request failed: {str(e)}")
    
    def test_list_my_bookings(self):
        """Test 6: List user's bookings"""
        print("\n=== Test 6: List My Bookings ===")
        
        if not self.token:
            self.log_test("List My Bookings", False, "No authentication token available")
            return
            
        url = f"{BACKEND_URL}/bookings/my"
        headers = {"Authorization": f"Bearer {self.token}"}
        
        try:
            response = requests.get(url, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                
                if isinstance(data, list):
                    if len(data) > 0:
                        booking = data[0]
                        required_fields = ["class_nome", "class_dia", "class_hora", "user_nome"]
                        
                        if all(field in booking for field in required_fields):
                            self.log_test("List My Bookings", True, 
                                        f"Found {len(data)} booking(s). First: {booking['class_nome']} "
                                        f"on {booking['class_dia']} at {booking['class_hora']}")
                        else:
                            missing = [f for f in required_fields if f not in booking]
                            self.log_test("List My Bookings", False, 
                                        f"Booking missing required fields: {missing}", booking)
                    else:
                        self.log_test("List My Bookings", True, "No bookings found (empty list)")
                else:
                    self.log_test("List My Bookings", False, 
                                "Response is not a list", data)
            else:
                self.log_test("List My Bookings", False, 
                            f"HTTP {response.status_code}", response.text)
                    
        except Exception as e:
            self.log_test("List My Bookings", False, f"Request failed: {str(e)}")
    
    def test_cancel_booking(self):
        """Test 7: Cancel booking"""
        print("\n=== Test 7: Cancel Booking ===")
        
        if not self.token:
            self.log_test("Cancel Booking", False, "No authentication token available")
            return
            
        if not self.first_class_id:
            self.log_test("Cancel Booking", False, "No class ID available for cancellation")
            return
            
        url = f"{BACKEND_URL}/bookings/{self.first_class_id}"
        headers = {"Authorization": f"Bearer {self.token}"}
        
        try:
            response = requests.delete(url, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "cancelada" in data["message"]:
                    self.log_test("Cancel Booking", True, "Booking cancelled successfully")
                else:
                    self.log_test("Cancel Booking", False, 
                                "Unexpected response format", data)
            else:
                if response.status_code == 404:
                    self.log_test("Cancel Booking", True, 
                                "No booking found to cancel (expected if not booked)")
                else:
                    self.log_test("Cancel Booking", False, 
                                f"HTTP {response.status_code}", response.text)
                    
        except Exception as e:
            self.log_test("Cancel Booking", False, f"Request failed: {str(e)}")
    
    def test_contact_form(self):
        """Test 8: Submit contact form"""
        print("\n=== Test 8: Contact Form ===")
        
        url = f"{BACKEND_URL}/contact"
        payload = {
            "nome": "Maria",
            "email": "maria@test.com",
            "mensagem": "Olá!"
        }
        
        try:
            response = requests.post(url, json=payload)
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "sucesso" in data["message"]:
                    self.log_test("Contact Form", True, "Contact form submitted successfully")
                else:
                    self.log_test("Contact Form", False, 
                                "Unexpected response format", data)
            else:
                self.log_test("Contact Form", False, 
                            f"HTTP {response.status_code}", response.text)
                    
        except Exception as e:
            self.log_test("Contact Form", False, f"Request failed: {str(e)}")
    
    def run_all_tests(self):
        """Run all tests in sequence"""
        print(f"🚀 Starting Gold Glove Backend API Tests")
        print(f"Backend URL: {BACKEND_URL}")
        print("=" * 60)
        
        # Run tests in order
        self.test_user_registration()
        self.test_user_login()
        self.test_list_classes()
        self.test_create_booking()
        self.test_verify_booking_status()
        self.test_list_my_bookings()
        self.test_cancel_booking()
        self.test_contact_form()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        print("\nDetailed Results:")
        for result in self.test_results:
            status = "✅" if result["success"] else "❌"
            print(f"{status} {result['test']}: {result['message']}")
        
        # Return overall success
        return passed == total

if __name__ == "__main__":
    tester = GoldGloveAPITester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All tests passed!")
        sys.exit(0)
    else:
        print("\n⚠️  Some tests failed!")
        sys.exit(1)