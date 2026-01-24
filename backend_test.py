#!/usr/bin/env python3

import requests
import json
import sys
from datetime import datetime, timedelta
import uuid

class SolsticeAPITester:
    def __init__(self, base_url="https://solarhub-11.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.tokens = {}  # Store tokens for different user roles
        self.users = {}   # Store user data for different roles
        self.test_data = {}  # Store created test data
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
            self.failed_tests.append(f"{name}: {details}")

    def make_request(self, method, endpoint, data=None, token=None, expected_status=None):
        """Make HTTP request with error handling"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return False, f"Unsupported method: {method}"

            if expected_status and response.status_code != expected_status:
                return False, f"Expected {expected_status}, got {response.status_code}: {response.text}"
            
            if response.status_code >= 400:
                return False, f"HTTP {response.status_code}: {response.text}"
            
            try:
                return True, response.json()
            except:
                return True, response.text

        except requests.exceptions.Timeout:
            return False, "Request timeout"
        except requests.exceptions.ConnectionError:
            return False, "Connection error"
        except Exception as e:
            return False, f"Request failed: {str(e)}"

    def test_health_check(self):
        """Test basic API health"""
        print("\n🔍 Testing API Health...")
        
        success, response = self.make_request('GET', '', expected_status=200)
        self.log_test("API Root Endpoint", success, response if not success else "")
        
        success, response = self.make_request('GET', 'health', expected_status=200)
        self.log_test("Health Check Endpoint", success, response if not success else "")

    def test_user_registration(self):
        """Test user registration for all roles"""
        print("\n🔍 Testing User Registration...")
        
        roles = ['admin', 'sales_partner', 'engineer', 'vendor', 'client']
        timestamp = datetime.now().strftime('%H%M%S')
        
        for role in roles:
            user_data = {
                "name": f"Test {role.title()} {timestamp}",
                "email": f"test_{role}_{timestamp}@solstice.com",
                "password": "TestPass123!",
                "role": role,
                "company_name": f"Test {role.title()} Company",
                "phone": "+91 9876543210"
            }
            
            success, response = self.make_request('POST', 'auth/register', user_data, expected_status=200)
            if success:
                self.users[role] = {
                    'data': user_data,
                    'response': response,
                    'token': response.get('access_token'),
                    'user_id': response.get('user', {}).get('id')
                }
                self.tokens[role] = response.get('access_token')
            
            self.log_test(f"Register {role}", success, response if not success else "")

    def test_user_login(self):
        """Test user login for all registered users"""
        print("\n🔍 Testing User Login...")
        
        for role, user_info in self.users.items():
            login_data = {
                "email": user_info['data']['email'],
                "password": user_info['data']['password']
            }
            
            success, response = self.make_request('POST', 'auth/login', login_data, expected_status=200)
            if success:
                # Update token in case it changed
                self.tokens[role] = response.get('access_token')
            
            self.log_test(f"Login {role}", success, response if not success else "")

    def test_auth_me(self):
        """Test getting current user info"""
        print("\n🔍 Testing Auth Me Endpoint...")
        
        for role, token in self.tokens.items():
            success, response = self.make_request('GET', 'auth/me', token=token, expected_status=200)
            self.log_test(f"Get current user ({role})", success, response if not success else "")

    def test_ai_analysis(self):
        """Test AI roof analysis"""
        print("\n🔍 Testing AI Analysis...")
        
        # Test with admin token
        admin_token = self.tokens.get('admin') or self.tokens.get('sales_partner')
        if not admin_token:
            self.log_test("AI Analysis", False, "No admin/sales_partner token available")
            return
        
        # Test with mock image URL
        analysis_data = {
            "image_url": "https://images.unsplash.com/photo-1758304481667-71d545c91241?w=800",
            "latitude": 19.076,
            "longitude": 72.8777
        }
        
        success, response = self.make_request('POST', 'ai/analyze-roof', analysis_data, token=admin_token)
        if success and response.get('analysis'):
            self.test_data['ai_analysis'] = response['analysis']
        
        self.log_test("AI Roof Analysis", success, response if not success else "")

    def test_leads_management(self):
        """Test lead creation and management"""
        print("\n🔍 Testing Leads Management...")
        
        admin_token = self.tokens.get('admin') or self.tokens.get('sales_partner')
        if not admin_token:
            self.log_test("Lead Management", False, "No admin/sales_partner token available")
            return
        
        # Create a lead
        lead_data = {
            "company_name": "Test Solar Company Ltd",
            "address": "Industrial Area, Plot 123",
            "city": "Mumbai",
            "state": "Maharashtra",
            "owner_name": "Mr. Test Owner",
            "owner_phone": "+91 9876543210",
            "owner_email": "owner@testsolar.com",
            "roof_area_sqm": 500.0,
            "estimated_capacity_kw": 100.0,
            "latitude": 19.076,
            "longitude": 72.8777,
            "ai_analysis_result": self.test_data.get('ai_analysis')
        }
        
        success, response = self.make_request('POST', 'leads', lead_data, token=admin_token, expected_status=200)
        if success:
            self.test_data['lead_id'] = response.get('id')
        self.log_test("Create Lead", success, response if not success else "")
        
        # Get all leads
        success, response = self.make_request('GET', 'leads', token=admin_token)
        self.log_test("Get All Leads", success, response if not success else "")
        
        # Get specific lead
        if self.test_data.get('lead_id'):
            success, response = self.make_request('GET', f"leads/{self.test_data['lead_id']}", token=admin_token)
            self.log_test("Get Specific Lead", success, response if not success else "")
            
            # Update lead
            update_data = {"status": "qualified", "notes": "Test lead updated"}
            success, response = self.make_request('PATCH', f"leads/{self.test_data['lead_id']}", update_data, token=admin_token)
            self.log_test("Update Lead", success, response if not success else "")

    def test_estimates_management(self):
        """Test estimate creation and management"""
        print("\n🔍 Testing Estimates Management...")
        
        admin_token = self.tokens.get('admin') or self.tokens.get('sales_partner')
        if not admin_token or not self.test_data.get('lead_id'):
            self.log_test("Estimate Management", False, "No admin token or lead_id available")
            return
        
        # Create estimate
        estimate_data = {
            "lead_id": self.test_data['lead_id'],
            "plant_capacity_kw": 100.0,
            "cost_per_watt": 45.0,
            "electricity_rate": 8.0,
            "notes": "Test estimate"
        }
        
        success, response = self.make_request('POST', 'estimates', estimate_data, token=admin_token, expected_status=200)
        if success:
            self.test_data['estimate_id'] = response.get('id')
        self.log_test("Create Estimate", success, response if not success else "")
        
        # Get all estimates
        success, response = self.make_request('GET', 'estimates', token=admin_token)
        self.log_test("Get All Estimates", success, response if not success else "")

    def test_rfq_management(self):
        """Test RFQ creation and management"""
        print("\n🔍 Testing RFQ Management...")
        
        admin_token = self.tokens.get('admin') or self.tokens.get('sales_partner')
        if not admin_token or not self.test_data.get('estimate_id'):
            self.log_test("RFQ Management", False, "No admin token or estimate_id available")
            return
        
        # Create RFQ
        rfq_data = {
            "lead_id": self.test_data['lead_id'],
            "estimate_id": self.test_data['estimate_id'],
            "title": "Solar Panels for 100kW Plant",
            "description": "High quality mono PERC solar panels required",
            "category": "materials",
            "items": [
                {"name": "Solar Panel 545W", "quantity": 200, "unit": "nos"},
                {"name": "Mounting Structure", "quantity": 440, "unit": "sqm"}
            ],
            "deadline": (datetime.now() + timedelta(days=30)).strftime('%Y-%m-%d')
        }
        
        success, response = self.make_request('POST', 'rfqs', rfq_data, token=admin_token, expected_status=200)
        if success:
            self.test_data['rfq_id'] = response.get('id')
        self.log_test("Create RFQ", success, response if not success else "")
        
        # Get all RFQs
        success, response = self.make_request('GET', 'rfqs', token=admin_token)
        self.log_test("Get All RFQs", success, response if not success else "")

    def test_vendor_bidding(self):
        """Test vendor bidding system"""
        print("\n🔍 Testing Vendor Bidding...")
        
        vendor_token = self.tokens.get('vendor')
        if not vendor_token or not self.test_data.get('rfq_id'):
            self.log_test("Vendor Bidding", False, "No vendor token or rfq_id available")
            return
        
        # Submit bid
        bid_data = {
            "rfq_id": self.test_data['rfq_id'],
            "total_amount": 4500000.0,  # 45 lakh
            "item_prices": [
                {"name": "Solar Panel 545W", "unit_price": 20000, "total": 4000000},
                {"name": "Mounting Structure", "unit_price": 1136, "total": 500000}
            ],
            "delivery_days": 30,
            "warranty_months": 25,
            "notes": "Premium quality panels with 25-year warranty"
        }
        
        success, response = self.make_request('POST', 'bids', bid_data, token=vendor_token, expected_status=200)
        if success:
            self.test_data['bid_id'] = response.get('id')
        self.log_test("Submit Vendor Bid", success, response if not success else "")
        
        # Get vendor's bids
        success, response = self.make_request('GET', 'bids', token=vendor_token)
        self.log_test("Get Vendor Bids", success, response if not success else "")

    def test_task_management(self):
        """Test task creation and management"""
        print("\n🔍 Testing Task Management...")
        
        admin_token = self.tokens.get('admin')
        engineer_token = self.tokens.get('engineer')
        
        if not admin_token or not engineer_token:
            self.log_test("Task Management", False, "No admin or engineer token available")
            return
        
        # Create task
        task_data = {
            "title": "Site Survey Required",
            "description": "Conduct detailed site survey for solar installation",
            "assigned_to": self.users['engineer']['user_id'],
            "lead_id": self.test_data.get('lead_id'),
            "due_date": (datetime.now() + timedelta(days=7)).strftime('%Y-%m-%d'),
            "priority": "high"
        }
        
        success, response = self.make_request('POST', 'tasks', task_data, token=admin_token, expected_status=200)
        if success:
            self.test_data['task_id'] = response.get('id')
        self.log_test("Create Task", success, response if not success else "")
        
        # Get tasks (engineer view)
        success, response = self.make_request('GET', 'tasks', token=engineer_token)
        self.log_test("Get Engineer Tasks", success, response if not success else "")
        
        # Update task status
        if self.test_data.get('task_id'):
            success, response = self.make_request('PATCH', f"tasks/{self.test_data['task_id']}/status?status=in_progress", token=engineer_token)
            self.log_test("Update Task Status", success, response if not success else "")

    def test_engineering_design(self):
        """Test engineering design tool"""
        print("\n🔍 Testing Engineering Design...")
        
        engineer_token = self.tokens.get('engineer') or self.tokens.get('admin')
        if not engineer_token or not self.test_data.get('lead_id'):
            self.log_test("Engineering Design", False, "No engineer token or lead_id available")
            return
        
        # Create plant design
        design_data = {
            "lead_id": self.test_data['lead_id'],
            "connected_load_kw": 100.0,
            "monthly_consumption_kwh": 15000.0,
            "electricity_cost_per_unit": 8.0,
            "roof_type": "flat",
            "structure_strength": "good",
            "shadow_analysis": "Minimal shading from adjacent building",
            "consumption_pattern": "commercial",
            "inverter_type": "string",
            "panel_type": "mono_perc",
            "notes": "Optimal design for commercial usage"
        }
        
        success, response = self.make_request('POST', 'engineering/design', design_data, token=engineer_token, expected_status=200)
        if success:
            self.test_data['design_id'] = response.get('id')
        self.log_test("Create Plant Design", success, response if not success else "")
        
        # Get all designs
        success, response = self.make_request('GET', 'engineering/designs', token=engineer_token)
        self.log_test("Get Engineering Designs", success, response if not success else "")

    def test_client_tickets(self):
        """Test client ticket system"""
        print("\n🔍 Testing Client Tickets...")
        
        client_token = self.tokens.get('client')
        admin_token = self.tokens.get('admin')
        
        if not client_token:
            self.log_test("Client Tickets", False, "No client token available")
            return
        
        # Create ticket
        ticket_data = {
            "subject": "Plant Performance Issue",
            "description": "Solar plant generation is lower than expected",
            "category": "troubleshoot",
            "priority": "medium"
        }
        
        success, response = self.make_request('POST', 'tickets', ticket_data, token=client_token, expected_status=200)
        if success:
            self.test_data['ticket_id'] = response.get('id')
        self.log_test("Create Client Ticket", success, response if not success else "")
        
        # Get client tickets
        success, response = self.make_request('GET', 'tickets', token=client_token)
        self.log_test("Get Client Tickets", success, response if not success else "")
        
        # Admin respond to ticket
        if admin_token and self.test_data.get('ticket_id'):
            success, response = self.make_request('POST', f"tickets/{self.test_data['ticket_id']}/respond?message=We will investigate this issue", token=admin_token)
            self.log_test("Admin Respond to Ticket", success, response if not success else "")

    def test_dashboard_stats(self):
        """Test dashboard statistics for all roles"""
        print("\n🔍 Testing Dashboard Stats...")
        
        for role, token in self.tokens.items():
            success, response = self.make_request('GET', 'stats/dashboard', token=token)
            self.log_test(f"Dashboard Stats ({role})", success, response if not success else "")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Solstice Backend API Tests")
        print("=" * 50)
        
        # Basic connectivity
        self.test_health_check()
        
        # Authentication
        self.test_user_registration()
        self.test_user_login()
        self.test_auth_me()
        
        # Core functionality
        self.test_ai_analysis()
        self.test_leads_management()
        self.test_estimates_management()
        self.test_rfq_management()
        self.test_vendor_bidding()
        self.test_task_management()
        self.test_engineering_design()
        self.test_client_tickets()
        self.test_dashboard_stats()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.failed_tests:
            print(f"\n❌ Failed Tests ({len(self.failed_tests)}):")
            for failure in self.failed_tests:
                print(f"  - {failure}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = SolsticeAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())