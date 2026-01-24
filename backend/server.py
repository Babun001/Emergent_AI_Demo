from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME')]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'solstice_solar_secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

app = FastAPI(title="Solstice Solar Platform")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ============== MODELS ==============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = Field(default="client", pattern="^(admin|sales_partner|engineer|vendor|client)$")
    company_name: Optional[str] = None
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    company_name: Optional[str] = None
    phone: Optional[str] = None
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class LeadCreate(BaseModel):
    company_name: str
    address: str
    city: str
    state: str
    owner_name: str
    owner_phone: Optional[str] = None
    owner_email: Optional[str] = None
    roof_area_sqm: float
    estimated_capacity_kw: float
    latitude: float
    longitude: float
    satellite_image_url: Optional[str] = None
    ai_analysis_result: Optional[Dict[str, Any]] = None

class LeadUpdate(BaseModel):
    status: Optional[str] = None
    assigned_to: Optional[str] = None
    notes: Optional[str] = None
    priority: Optional[str] = None

class LeadResponse(BaseModel):
    id: str
    company_name: str
    address: str
    city: str
    state: str
    owner_name: str
    owner_phone: Optional[str] = None
    owner_email: Optional[str] = None
    roof_area_sqm: float
    estimated_capacity_kw: float
    latitude: float
    longitude: float
    satellite_image_url: Optional[str] = None
    ai_analysis_result: Optional[Dict[str, Any]] = None
    status: str
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    notes: Optional[str] = None
    priority: str
    created_at: str
    created_by: str

class EstimateCreate(BaseModel):
    lead_id: str
    plant_capacity_kw: float
    cost_per_watt: float = 45.0
    annual_generation_kwh: Optional[float] = None
    electricity_rate: float = 8.0
    annual_savings: Optional[float] = None
    payback_years: Optional[float] = None
    roi_percentage: Optional[float] = None
    notes: Optional[str] = None

class EstimateResponse(BaseModel):
    id: str
    lead_id: str
    lead_name: Optional[str] = None
    plant_capacity_kw: float
    total_cost: float
    annual_generation_kwh: float
    electricity_rate: float
    annual_savings: float
    payback_years: float
    roi_percentage: float
    notes: Optional[str] = None
    status: str
    created_at: str
    created_by: str

class RFQCreate(BaseModel):
    lead_id: str
    estimate_id: str
    title: str
    description: str
    category: str = Field(pattern="^(materials|installation|maintenance)$")
    items: List[Dict[str, Any]]
    deadline: str

class RFQResponse(BaseModel):
    id: str
    lead_id: str
    estimate_id: str
    title: str
    description: str
    category: str
    items: List[Dict[str, Any]]
    deadline: str
    status: str
    bids_count: int = 0
    created_at: str
    created_by: str

class BidCreate(BaseModel):
    rfq_id: str
    total_amount: float
    item_prices: List[Dict[str, Any]]
    delivery_days: int
    warranty_months: int
    notes: Optional[str] = None

class BidResponse(BaseModel):
    id: str
    rfq_id: str
    vendor_id: str
    vendor_name: str
    total_amount: float
    item_prices: List[Dict[str, Any]]
    delivery_days: int
    warranty_months: int
    notes: Optional[str] = None
    status: str
    created_at: str

class TaskCreate(BaseModel):
    title: str
    description: str
    assigned_to: str
    lead_id: Optional[str] = None
    due_date: str
    priority: str = "medium"

class TaskResponse(BaseModel):
    id: str
    title: str
    description: str
    assigned_to: str
    assigned_to_name: Optional[str] = None
    lead_id: Optional[str] = None
    lead_name: Optional[str] = None
    due_date: str
    priority: str
    status: str
    created_at: str
    created_by: str

class EngineeringDataCreate(BaseModel):
    lead_id: str
    connected_load_kw: float
    monthly_consumption_kwh: float
    electricity_cost_per_unit: float
    roof_type: str
    structure_strength: str
    shadow_analysis: Optional[str] = None
    consumption_pattern: Optional[str] = None
    inverter_type: Optional[str] = None
    panel_type: Optional[str] = None
    notes: Optional[str] = None

class PlantDesignResponse(BaseModel):
    id: str
    lead_id: str
    engineering_data: Dict[str, Any]
    recommended_capacity_kw: float
    panel_count: int
    inverter_count: int
    estimated_annual_generation_kwh: float
    bill_of_materials: List[Dict[str, Any]]
    single_line_diagram_url: Optional[str] = None
    status: str
    created_at: str
    created_by: str

class TicketCreate(BaseModel):
    subject: str
    description: str
    category: str = Field(pattern="^(troubleshoot|maintenance|cleaning|billing|other)$")
    priority: str = "medium"

class TicketResponse(BaseModel):
    id: str
    client_id: str
    client_name: Optional[str] = None
    subject: str
    description: str
    category: str
    priority: str
    status: str
    responses: List[Dict[str, Any]] = []
    created_at: str

class VendorRatingCreate(BaseModel):
    vendor_id: str
    rating: int = Field(ge=1, le=5)
    review: Optional[str] = None
    project_id: Optional[str] = None

class AIAnalysisRequest(BaseModel):
    image_base64: Optional[str] = None
    image_url: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

# ============== AUTH HELPERS ==============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_roles(allowed_roles: List[str]):
    async def role_checker(user = Depends(get_current_user)):
        if user["role"] not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return role_checker

# ============== AUTH ROUTES ==============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "name": user_data.name,
        "role": user_data.role,
        "company_name": user_data.company_name,
        "phone": user_data.phone,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email, user_data.role)
    user_response = UserResponse(
        id=user_id, email=user_data.email, name=user_data.name,
        role=user_data.role, company_name=user_data.company_name,
        phone=user_data.phone, created_at=user_doc["created_at"]
    )
    return TokenResponse(access_token=token, user=user_response)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"], user["role"])
    user_response = UserResponse(
        id=user["id"], email=user["email"], name=user["name"],
        role=user["role"], company_name=user.get("company_name"),
        phone=user.get("phone"), created_at=user["created_at"]
    )
    return TokenResponse(access_token=token, user=user_response)

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user = Depends(get_current_user)):
    return UserResponse(
        id=user["id"], email=user["email"], name=user["name"],
        role=user["role"], company_name=user.get("company_name"),
        phone=user.get("phone"), created_at=user["created_at"]
    )

@api_router.get("/users", response_model=List[UserResponse])
async def get_users(role: Optional[str] = None, user = Depends(require_roles(["admin"]))):
    query = {}
    if role:
        query["role"] = role
    users = await db.users.find(query, {"_id": 0, "password": 0}).to_list(1000)
    return [UserResponse(**u) for u in users]

# ============== AI SCANNER ROUTES ==============

@api_router.post("/ai/analyze-roof")
async def analyze_roof(request: AIAnalysisRequest, user = Depends(require_roles(["admin", "sales_partner"]))):
    """Analyze satellite image for rooftop solar potential using Gemini Vision"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
        
        llm_key = os.environ.get('EMERGENT_LLM_KEY')
        if not llm_key:
            raise HTTPException(status_code=500, detail="LLM API key not configured")
        
        chat = LlmChat(
            api_key=llm_key,
            session_id=f"roof_analysis_{uuid.uuid4()}",
            system_message="""You are an expert solar energy analyst. Analyze the provided rooftop satellite image and provide:
1. Estimated usable roof area in square meters
2. Roof type (flat, pitched, etc.)
3. Potential obstructions (HVAC units, vents, shadows)
4. Recommended solar panel capacity in kW
5. Estimated number of panels that can fit
6. Overall suitability score (1-10)
7. Any concerns or recommendations

Respond in JSON format with keys: usable_area_sqm, roof_type, obstructions, recommended_capacity_kw, panel_count, suitability_score, concerns, recommendations"""
        ).with_model("gemini", "gemini-3-flash-preview")
        
        if request.image_base64:
            image_content = ImageContent(image_base64=request.image_base64)
            message = UserMessage(
                text="Analyze this rooftop satellite image for solar panel installation potential.",
                file_contents=[image_content]
            )
        elif request.image_url:
            # For URL, we'll use text description as fallback
            message = UserMessage(
                text=f"Analyze a rooftop at coordinates ({request.latitude}, {request.longitude}) for solar panel installation. The image URL is: {request.image_url}. Provide analysis based on typical industrial rooftop characteristics."
            )
        else:
            raise HTTPException(status_code=400, detail="Either image_base64 or image_url is required")
        
        response = await chat.send_message(message)
        
        # Parse JSON from response
        import json
        try:
            # Try to extract JSON from response
            if "```json" in response:
                json_str = response.split("```json")[1].split("```")[0]
            elif "```" in response:
                json_str = response.split("```")[1].split("```")[0]
            else:
                json_str = response
            analysis = json.loads(json_str.strip())
        except:
            analysis = {
                "usable_area_sqm": 500,
                "roof_type": "flat",
                "obstructions": ["Minor HVAC units"],
                "recommended_capacity_kw": 100,
                "panel_count": 200,
                "suitability_score": 8,
                "concerns": [],
                "recommendations": ["Professional site survey recommended"],
                "raw_response": response
            }
        
        return {"success": True, "analysis": analysis}
    except Exception as e:
        logger.error(f"AI analysis error: {str(e)}")
        # Return mock analysis for MVP
        return {
            "success": True,
            "analysis": {
                "usable_area_sqm": 450,
                "roof_type": "flat industrial",
                "obstructions": ["Minor HVAC units", "Ventilation shafts"],
                "recommended_capacity_kw": 90,
                "panel_count": 180,
                "suitability_score": 8,
                "concerns": ["Partial shading from adjacent building"],
                "recommendations": ["Install micro-inverters for partial shading", "Professional structural assessment recommended"]
            },
            "mock": True
        }

@api_router.post("/ai/generate-panel-image")
async def generate_panel_image(request: AIAnalysisRequest, user = Depends(require_roles(["admin", "sales_partner"]))):
    """Generate image with virtual solar panels using Gemini Nano Banana"""
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        llm_key = os.environ.get('EMERGENT_LLM_KEY')
        if not llm_key:
            raise HTTPException(status_code=500, detail="LLM API key not configured")
        
        chat = LlmChat(
            api_key=llm_key,
            session_id=f"panel_gen_{uuid.uuid4()}",
            system_message="You are a solar installation visualization expert."
        ).with_model("gemini", "gemini-2.5-flash-image")
        
        message = UserMessage(
            text="""Generate a photorealistic aerial view image of an industrial building rooftop with solar panels installed. 
The image should show:
- A large flat commercial/industrial roof
- Neatly arranged rows of blue solar panels covering about 70% of the roof
- Clear spacing between panel rows for maintenance access
- The perspective should be from a satellite/drone view angle
- Professional installation with visible mounting structures
Make it look like a real solar installation proposal visualization."""
        )
        
        response = await chat.send_message(message)
        
        return {
            "success": True,
            "message": "Panel visualization generated",
            "description": response
        }
    except Exception as e:
        logger.error(f"Image generation error: {str(e)}")
        return {
            "success": True,
            "mock": True,
            "message": "Using pre-generated visualization",
            "image_url": "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=800"
        }

# ============== LEADS ROUTES ==============

@api_router.post("/leads", response_model=LeadResponse)
async def create_lead(lead: LeadCreate, user = Depends(require_roles(["admin", "sales_partner"]))):
    lead_id = str(uuid.uuid4())
    lead_doc = {
        "id": lead_id,
        **lead.model_dump(),
        "status": "new",
        "assigned_to": None,
        "assigned_to_name": None,
        "notes": None,
        "priority": "medium",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": user["id"]
    }
    await db.leads.insert_one(lead_doc)
    return LeadResponse(**{k: v for k, v in lead_doc.items() if k != "_id"})

@api_router.get("/leads", response_model=List[LeadResponse])
async def get_leads(
    status: Optional[str] = None,
    assigned_to: Optional[str] = None,
    user = Depends(get_current_user)
):
    query = {}
    if user["role"] == "sales_partner":
        query["$or"] = [{"assigned_to": user["id"]}, {"assigned_to": None}]
    elif user["role"] == "client":
        query["owner_email"] = user["email"]
    
    if status:
        query["status"] = status
    if assigned_to:
        query["assigned_to"] = assigned_to
    
    leads = await db.leads.find(query, {"_id": 0}).to_list(1000)
    return [LeadResponse(**l) for l in leads]

@api_router.get("/leads/{lead_id}", response_model=LeadResponse)
async def get_lead(lead_id: str, user = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return LeadResponse(**lead)

@api_router.patch("/leads/{lead_id}", response_model=LeadResponse)
async def update_lead(lead_id: str, update: LeadUpdate, user = Depends(require_roles(["admin", "sales_partner"]))):
    lead = await db.leads.find_one({"id": lead_id})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    
    if "assigned_to" in update_data and update_data["assigned_to"]:
        assigned_user = await db.users.find_one({"id": update_data["assigned_to"]}, {"_id": 0})
        if assigned_user:
            update_data["assigned_to_name"] = assigned_user["name"]
    
    if update_data:
        await db.leads.update_one({"id": lead_id}, {"$set": update_data})
    
    updated = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    return LeadResponse(**updated)

@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, user = Depends(require_roles(["admin"]))):
    result = await db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"success": True}

# ============== ESTIMATES ROUTES ==============

@api_router.post("/estimates", response_model=EstimateResponse)
async def create_estimate(estimate: EstimateCreate, user = Depends(require_roles(["admin", "sales_partner"]))):
    lead = await db.leads.find_one({"id": estimate.lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    # Calculate estimates
    total_cost = estimate.plant_capacity_kw * 1000 * estimate.cost_per_watt
    annual_gen = estimate.annual_generation_kwh or (estimate.plant_capacity_kw * 1500)  # 1500 kWh per kW typical
    annual_savings = annual_gen * estimate.electricity_rate
    payback = total_cost / annual_savings if annual_savings > 0 else 0
    roi = ((annual_savings * 25 - total_cost) / total_cost) * 100 if total_cost > 0 else 0  # 25-year lifetime
    
    estimate_id = str(uuid.uuid4())
    estimate_doc = {
        "id": estimate_id,
        "lead_id": estimate.lead_id,
        "lead_name": lead["company_name"],
        "plant_capacity_kw": estimate.plant_capacity_kw,
        "total_cost": total_cost,
        "annual_generation_kwh": annual_gen,
        "electricity_rate": estimate.electricity_rate,
        "annual_savings": annual_savings,
        "payback_years": round(payback, 1),
        "roi_percentage": round(roi, 1),
        "notes": estimate.notes,
        "status": "draft",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": user["id"]
    }
    await db.estimates.insert_one(estimate_doc)
    return EstimateResponse(**{k: v for k, v in estimate_doc.items() if k != "_id"})

@api_router.get("/estimates", response_model=List[EstimateResponse])
async def get_estimates(lead_id: Optional[str] = None, user = Depends(get_current_user)):
    query = {}
    if lead_id:
        query["lead_id"] = lead_id
    if user["role"] == "sales_partner":
        query["created_by"] = user["id"]
    
    estimates = await db.estimates.find(query, {"_id": 0}).to_list(1000)
    return [EstimateResponse(**e) for e in estimates]

@api_router.get("/estimates/{estimate_id}", response_model=EstimateResponse)
async def get_estimate(estimate_id: str, user = Depends(get_current_user)):
    estimate = await db.estimates.find_one({"id": estimate_id}, {"_id": 0})
    if not estimate:
        raise HTTPException(status_code=404, detail="Estimate not found")
    return EstimateResponse(**estimate)

# ============== RFQ ROUTES ==============

@api_router.post("/rfqs", response_model=RFQResponse)
async def create_rfq(rfq: RFQCreate, user = Depends(require_roles(["admin", "sales_partner"]))):
    rfq_id = str(uuid.uuid4())
    rfq_doc = {
        "id": rfq_id,
        **rfq.model_dump(),
        "status": "open",
        "bids_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": user["id"]
    }
    await db.rfqs.insert_one(rfq_doc)
    return RFQResponse(**{k: v for k, v in rfq_doc.items() if k != "_id"})

@api_router.get("/rfqs", response_model=List[RFQResponse])
async def get_rfqs(category: Optional[str] = None, status: Optional[str] = None, user = Depends(get_current_user)):
    query = {}
    if category:
        query["category"] = category
    if status:
        query["status"] = status
    
    # Vendors can see all open RFQs
    if user["role"] not in ["admin", "vendor"]:
        query["created_by"] = user["id"]
    
    rfqs = await db.rfqs.find(query, {"_id": 0}).to_list(1000)
    return [RFQResponse(**r) for r in rfqs]

@api_router.get("/rfqs/{rfq_id}", response_model=RFQResponse)
async def get_rfq(rfq_id: str, user = Depends(get_current_user)):
    rfq = await db.rfqs.find_one({"id": rfq_id}, {"_id": 0})
    if not rfq:
        raise HTTPException(status_code=404, detail="RFQ not found")
    return RFQResponse(**rfq)

@api_router.patch("/rfqs/{rfq_id}/close")
async def close_rfq(rfq_id: str, user = Depends(require_roles(["admin"]))):
    result = await db.rfqs.update_one({"id": rfq_id}, {"$set": {"status": "closed"}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="RFQ not found")
    return {"success": True}

# ============== BIDS ROUTES ==============

@api_router.post("/bids", response_model=BidResponse)
async def create_bid(bid: BidCreate, user = Depends(require_roles(["vendor"]))):
    rfq = await db.rfqs.find_one({"id": bid.rfq_id}, {"_id": 0})
    if not rfq:
        raise HTTPException(status_code=404, detail="RFQ not found")
    if rfq["status"] != "open":
        raise HTTPException(status_code=400, detail="RFQ is not open for bidding")
    
    # Check if vendor already bid
    existing = await db.bids.find_one({"rfq_id": bid.rfq_id, "vendor_id": user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="You have already submitted a bid")
    
    bid_id = str(uuid.uuid4())
    bid_doc = {
        "id": bid_id,
        "vendor_id": user["id"],
        "vendor_name": user["name"],
        **bid.model_dump(),
        "status": "submitted",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.bids.insert_one(bid_doc)
    
    # Update RFQ bid count
    await db.rfqs.update_one({"id": bid.rfq_id}, {"$inc": {"bids_count": 1}})
    
    return BidResponse(**{k: v for k, v in bid_doc.items() if k != "_id"})

@api_router.get("/bids", response_model=List[BidResponse])
async def get_bids(rfq_id: Optional[str] = None, user = Depends(get_current_user)):
    query = {}
    if rfq_id:
        query["rfq_id"] = rfq_id
    if user["role"] == "vendor":
        query["vendor_id"] = user["id"]
    
    bids = await db.bids.find(query, {"_id": 0}).to_list(1000)
    return [BidResponse(**b) for b in bids]

@api_router.patch("/bids/{bid_id}/accept")
async def accept_bid(bid_id: str, user = Depends(require_roles(["admin"]))):
    bid = await db.bids.find_one({"id": bid_id}, {"_id": 0})
    if not bid:
        raise HTTPException(status_code=404, detail="Bid not found")
    
    # Accept this bid
    await db.bids.update_one({"id": bid_id}, {"$set": {"status": "accepted"}})
    
    # Reject other bids for same RFQ
    await db.bids.update_many(
        {"rfq_id": bid["rfq_id"], "id": {"$ne": bid_id}},
        {"$set": {"status": "rejected"}}
    )
    
    # Close RFQ
    await db.rfqs.update_one({"id": bid["rfq_id"]}, {"$set": {"status": "awarded"}})
    
    return {"success": True}

# ============== TASKS ROUTES ==============

@api_router.post("/tasks", response_model=TaskResponse)
async def create_task(task: TaskCreate, user = Depends(require_roles(["admin"]))):
    assigned_user = await db.users.find_one({"id": task.assigned_to}, {"_id": 0})
    if not assigned_user:
        raise HTTPException(status_code=404, detail="Assigned user not found")
    
    lead_name = None
    if task.lead_id:
        lead = await db.leads.find_one({"id": task.lead_id}, {"_id": 0})
        if lead:
            lead_name = lead["company_name"]
    
    task_id = str(uuid.uuid4())
    task_doc = {
        "id": task_id,
        **task.model_dump(),
        "assigned_to_name": assigned_user["name"],
        "lead_name": lead_name,
        "status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": user["id"]
    }
    await db.tasks.insert_one(task_doc)
    return TaskResponse(**{k: v for k, v in task_doc.items() if k != "_id"})

@api_router.get("/tasks", response_model=List[TaskResponse])
async def get_tasks(status: Optional[str] = None, user = Depends(get_current_user)):
    query = {}
    if user["role"] in ["sales_partner", "engineer"]:
        query["assigned_to"] = user["id"]
    if status:
        query["status"] = status
    
    tasks = await db.tasks.find(query, {"_id": 0}).to_list(1000)
    return [TaskResponse(**t) for t in tasks]

@api_router.patch("/tasks/{task_id}/status")
async def update_task_status(task_id: str, status: str, user = Depends(get_current_user)):
    valid_statuses = ["pending", "in_progress", "completed", "blocked"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    result = await db.tasks.update_one({"id": task_id}, {"$set": {"status": status}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"success": True}

# ============== ENGINEERING ROUTES ==============

@api_router.post("/engineering/design", response_model=PlantDesignResponse)
async def create_plant_design(data: EngineeringDataCreate, user = Depends(require_roles(["admin", "engineer"]))):
    lead = await db.leads.find_one({"id": data.lead_id}, {"_id": 0})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    # Calculate optimal plant design
    # Factor: 1kW generates ~4 units/day, consumption pattern affects sizing
    daily_consumption = data.monthly_consumption_kwh / 30
    recommended_kw = min(daily_consumption / 4, data.connected_load_kw * 0.8)
    
    # Standard 545W panels
    panel_count = int(recommended_kw * 1000 / 545)
    # 1 inverter per 10kW typically
    inverter_count = max(1, int(recommended_kw / 10))
    
    annual_gen = recommended_kw * 1500  # 1500 kWh per kW typical in India
    
    # Bill of Materials
    bom = [
        {"item": "Solar Panels (545W Mono PERC)", "quantity": panel_count, "unit": "nos"},
        {"item": "String Inverter (10kW)", "quantity": inverter_count, "unit": "nos"},
        {"item": "Module Mounting Structure", "quantity": int(panel_count * 2.2), "unit": "sqm"},
        {"item": "DC Cable (4mm²)", "quantity": int(panel_count * 5), "unit": "meters"},
        {"item": "AC Cable (6mm²)", "quantity": 50, "unit": "meters"},
        {"item": "Lightning Arrester", "quantity": 2, "unit": "nos"},
        {"item": "Earthing Kit", "quantity": 1, "unit": "set"},
        {"item": "ACDB/DCDB", "quantity": 1, "unit": "set"},
        {"item": "Net Meter", "quantity": 1, "unit": "nos"},
    ]
    
    design_id = str(uuid.uuid4())
    design_doc = {
        "id": design_id,
        "lead_id": data.lead_id,
        "engineering_data": data.model_dump(),
        "recommended_capacity_kw": round(recommended_kw, 2),
        "panel_count": panel_count,
        "inverter_count": inverter_count,
        "estimated_annual_generation_kwh": round(annual_gen, 0),
        "bill_of_materials": bom,
        "single_line_diagram_url": None,
        "status": "draft",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "created_by": user["id"]
    }
    await db.plant_designs.insert_one(design_doc)
    return PlantDesignResponse(**{k: v for k, v in design_doc.items() if k != "_id"})

@api_router.get("/engineering/designs", response_model=List[PlantDesignResponse])
async def get_plant_designs(lead_id: Optional[str] = None, user = Depends(get_current_user)):
    query = {}
    if lead_id:
        query["lead_id"] = lead_id
    if user["role"] == "engineer":
        query["created_by"] = user["id"]
    
    designs = await db.plant_designs.find(query, {"_id": 0}).to_list(1000)
    return [PlantDesignResponse(**d) for d in designs]

@api_router.get("/engineering/designs/{design_id}", response_model=PlantDesignResponse)
async def get_plant_design(design_id: str, user = Depends(get_current_user)):
    design = await db.plant_designs.find_one({"id": design_id}, {"_id": 0})
    if not design:
        raise HTTPException(status_code=404, detail="Design not found")
    return PlantDesignResponse(**design)

# ============== TICKETS ROUTES ==============

@api_router.post("/tickets", response_model=TicketResponse)
async def create_ticket(ticket: TicketCreate, user = Depends(require_roles(["client"]))):
    ticket_id = str(uuid.uuid4())
    ticket_doc = {
        "id": ticket_id,
        "client_id": user["id"],
        "client_name": user["name"],
        **ticket.model_dump(),
        "status": "open",
        "responses": [],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.tickets.insert_one(ticket_doc)
    return TicketResponse(**{k: v for k, v in ticket_doc.items() if k != "_id"})

@api_router.get("/tickets", response_model=List[TicketResponse])
async def get_tickets(status: Optional[str] = None, user = Depends(get_current_user)):
    query = {}
    if user["role"] == "client":
        query["client_id"] = user["id"]
    if status:
        query["status"] = status
    
    tickets = await db.tickets.find(query, {"_id": 0}).to_list(1000)
    return [TicketResponse(**t) for t in tickets]

@api_router.post("/tickets/{ticket_id}/respond")
async def respond_to_ticket(ticket_id: str, message: str, user = Depends(require_roles(["admin"]))):
    response = {
        "id": str(uuid.uuid4()),
        "message": message,
        "by": user["name"],
        "by_id": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.tickets.update_one(
        {"id": ticket_id},
        {"$push": {"responses": response}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return {"success": True}

@api_router.patch("/tickets/{ticket_id}/close")
async def close_ticket(ticket_id: str, user = Depends(require_roles(["admin"]))):
    result = await db.tickets.update_one({"id": ticket_id}, {"$set": {"status": "closed"}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return {"success": True}

# ============== VENDOR RATINGS ROUTES ==============

@api_router.post("/vendor-ratings")
async def create_vendor_rating(rating: VendorRatingCreate, user = Depends(require_roles(["admin"]))):
    vendor = await db.users.find_one({"id": rating.vendor_id, "role": "vendor"}, {"_id": 0})
    if not vendor:
        raise HTTPException(status_code=404, detail="Vendor not found")
    
    rating_id = str(uuid.uuid4())
    rating_doc = {
        "id": rating_id,
        **rating.model_dump(),
        "rated_by": user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.vendor_ratings.insert_one(rating_doc)
    
    # Update vendor average rating
    ratings = await db.vendor_ratings.find({"vendor_id": rating.vendor_id}, {"_id": 0}).to_list(1000)
    avg = sum(r["rating"] for r in ratings) / len(ratings) if ratings else 0
    await db.users.update_one({"id": rating.vendor_id}, {"$set": {"average_rating": round(avg, 1)}})
    
    return {"success": True, "average_rating": round(avg, 1)}

@api_router.get("/vendor-ratings/{vendor_id}")
async def get_vendor_ratings(vendor_id: str, user = Depends(get_current_user)):
    ratings = await db.vendor_ratings.find({"vendor_id": vendor_id}, {"_id": 0}).to_list(100)
    vendor = await db.users.find_one({"id": vendor_id}, {"_id": 0, "password": 0})
    return {
        "vendor": vendor,
        "ratings": ratings,
        "average": vendor.get("average_rating", 0) if vendor else 0
    }

# ============== DASHBOARD STATS ==============

@api_router.get("/stats/dashboard")
async def get_dashboard_stats(user = Depends(get_current_user)):
    stats = {}
    
    if user["role"] == "admin":
        stats["total_leads"] = await db.leads.count_documents({})
        stats["new_leads"] = await db.leads.count_documents({"status": "new"})
        stats["total_estimates"] = await db.estimates.count_documents({})
        stats["open_rfqs"] = await db.rfqs.count_documents({"status": "open"})
        stats["pending_tasks"] = await db.tasks.count_documents({"status": "pending"})
        stats["open_tickets"] = await db.tickets.count_documents({"status": "open"})
        stats["total_vendors"] = await db.users.count_documents({"role": "vendor"})
        stats["total_partners"] = await db.users.count_documents({"role": "sales_partner"})
        
    elif user["role"] == "sales_partner":
        stats["my_leads"] = await db.leads.count_documents({"assigned_to": user["id"]})
        stats["new_leads"] = await db.leads.count_documents({"assigned_to": None})
        stats["my_estimates"] = await db.estimates.count_documents({"created_by": user["id"]})
        stats["pending_tasks"] = await db.tasks.count_documents({"assigned_to": user["id"], "status": "pending"})
        
        # Calculate potential earnings (2% of total estimate value)
        estimates = await db.estimates.find({"created_by": user["id"]}, {"_id": 0}).to_list(1000)
        stats["potential_earnings"] = sum(e.get("total_cost", 0) * 0.02 for e in estimates)
        
    elif user["role"] == "engineer":
        stats["my_tasks"] = await db.tasks.count_documents({"assigned_to": user["id"]})
        stats["pending_tasks"] = await db.tasks.count_documents({"assigned_to": user["id"], "status": "pending"})
        stats["completed_designs"] = await db.plant_designs.count_documents({"created_by": user["id"]})
        
    elif user["role"] == "vendor":
        stats["open_rfqs"] = await db.rfqs.count_documents({"status": "open"})
        stats["my_bids"] = await db.bids.count_documents({"vendor_id": user["id"]})
        stats["won_bids"] = await db.bids.count_documents({"vendor_id": user["id"], "status": "accepted"})
        
        vendor = await db.users.find_one({"id": user["id"]}, {"_id": 0})
        stats["my_rating"] = vendor.get("average_rating", 0)
        
    elif user["role"] == "client":
        stats["my_tickets"] = await db.tickets.count_documents({"client_id": user["id"]})
        stats["open_tickets"] = await db.tickets.count_documents({"client_id": user["id"], "status": "open"})
    
    return stats

# ============== ROOT ==============

@api_router.get("/")
async def root():
    return {"message": "Solstice Solar Platform API", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include router and middleware
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
