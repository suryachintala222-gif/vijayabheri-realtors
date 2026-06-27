import urllib.request
import json

def test_contact():
    print("Testing /api/contact endpoint...")
    url = "http://localhost:5000/api/contact"
    data = {
        "name": "Test Customer",
        "phone": "+919876543210",
        "email": "testcustomer@example.com",
        "subject": "Interested in VB Oak Ville",
        "message": "Hello, I would like to query about the pricing of 300 Sq Yards villas."
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            res_data = response.read().decode('utf-8')
            print("Response:", res_data)
            res_json = json.loads(res_data)
            assert res_json.get('success') == True
            print("Contact test PASSED!")
    except Exception as e:
        print("Contact test FAILED:", e)

def test_book():
    print("\nTesting /api/book endpoint...")
    url = "http://localhost:5000/api/book"
    data = {
        "name": "Test Visitor",
        "phone": "+919000000001",
        "email": "visitor@example.com",
        "project": "VB Arcade",
        "visitDate": "2026-07-10",
        "message": "Require pick up from Nagole Metro Station."
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            res_data = response.read().decode('utf-8')
            print("Response:", res_data)
            res_json = json.loads(res_data)
            assert res_json.get('success') == True
            print("Booking test PASSED!")
    except Exception as e:
        print("Booking test FAILED:", e)

if __name__ == "__main__":
    test_contact()
    test_book()
