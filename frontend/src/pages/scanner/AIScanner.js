import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { aiAPI, leadsAPI } from '../../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Progress } from '../../components/ui/progress';
import {
  Scan,
  Upload,
  Zap,
  MapPin,
  Building2,
  User,
  Check,
  AlertCircle,
  Loader2,
  Image,
  Save,
} from 'lucide-react';
import { formatNumber } from '../../lib/utils';
import { toast } from 'sonner';

// Mock satellite images for MVP
const MOCK_SATELLITE_IMAGES = [
  'https://images.unsplash.com/photo-1758304481667-71d545c91241?w=800',
  'https://images.unsplash.com/photo-1758304481470-033144637e03?w=800',
];

const AIScanner = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [step, setStep] = useState(1); // 1: upload, 2: scanning, 3: results, 4: save
  const [imagePreview, setImagePreview] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [saving, setSaving] = useState(false);
  
  const [leadForm, setLeadForm] = useState({
    company_name: '',
    address: '',
    city: '',
    state: '',
    owner_name: '',
    owner_phone: '',
    owner_email: '',
    latitude: 19.076,
    longitude: 72.8777,
  });

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
        // Extract base64 data
        const base64 = reader.result.split(',')[1];
        setImageBase64(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const selectMockImage = (url) => {
    setImagePreview(url);
    setImageBase64(null); // Will use URL-based analysis
  };

  const startScan = async () => {
    if (!imagePreview) {
      toast.error('Please upload or select an image first');
      return;
    }

    setStep(2);
    setScanProgress(0);

    // Simulate scanning progress
    const progressInterval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 300);

    try {
      const response = await aiAPI.analyzeRoof({
        image_base64: imageBase64,
        image_url: imageBase64 ? null : imagePreview,
        latitude: leadForm.latitude,
        longitude: leadForm.longitude,
      });

      clearInterval(progressInterval);
      setScanProgress(100);

      setTimeout(() => {
        setAnalysisResult(response.data.analysis);
        setStep(3);
      }, 500);
    } catch (error) {
      clearInterval(progressInterval);
      toast.error('Scan failed. Please try again.');
      setStep(1);
    }
  };

  const saveLead = async () => {
    if (!leadForm.company_name || !leadForm.city || !leadForm.owner_name) {
      toast.error('Please fill in required fields');
      return;
    }

    setSaving(true);
    try {
      const leadData = {
        ...leadForm,
        roof_area_sqm: analysisResult?.usable_area_sqm || 500,
        estimated_capacity_kw: analysisResult?.recommended_capacity_kw || 100,
        satellite_image_url: imagePreview,
        ai_analysis_result: analysisResult,
      };

      const response = await leadsAPI.create(leadData);
      toast.success('Lead saved successfully!');
      navigate(`/leads/${response.data.id}`);
    } catch (error) {
      toast.error('Failed to save lead');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="ai-scanner-page">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>
          AI Roof Scanner
        </h1>
        <p className="text-slate-600 mt-1">
          Analyze satellite images to identify solar potential on industrial rooftops
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-4">
        {[1, 2, 3, 4].map((s) => (
          <React.Fragment key={s}>
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-medium transition-colors ${
              step >= s ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-500'
            }`}>
              {step > s ? <Check className="w-5 h-5" /> : s}
            </div>
            {s < 4 && (
              <div className={`w-16 h-1 rounded ${step > s ? 'bg-orange-500' : 'bg-slate-200'}`} />
            )}
          </React.Fragment>
        ))}
      </div>
      <div className="flex justify-center gap-8 text-sm text-slate-500">
        <span className={step >= 1 ? 'text-orange-600 font-medium' : ''}>Upload</span>
        <span className={step >= 2 ? 'text-orange-600 font-medium' : ''}>Scan</span>
        <span className={step >= 3 ? 'text-orange-600 font-medium' : ''}>Results</span>
        <span className={step >= 4 ? 'text-orange-600 font-medium' : ''}>Save</span>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left Panel - Image */}
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Image className="w-5 h-5" />
              Satellite Image
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!imagePreview ? (
              <div className="space-y-6">
                {/* Upload Area */}
                <div
                  className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-orange-400 hover:bg-orange-50/50 transition-colors cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="upload-area"
                >
                  <Upload className="w-12 h-12 mx-auto mb-4 text-slate-400" />
                  <p className="text-slate-600 mb-2">Drop satellite image here or click to upload</p>
                  <p className="text-sm text-slate-400">Supports JPEG, PNG, WebP</p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                    data-testid="file-input"
                  />
                </div>

                {/* Mock Images */}
                <div>
                  <p className="text-sm text-slate-500 mb-3">Or use sample images:</p>
                  <div className="grid grid-cols-2 gap-3">
                    {MOCK_SATELLITE_IMAGES.map((url, i) => (
                      <div
                        key={i}
                        className="relative rounded-lg overflow-hidden cursor-pointer hover:ring-2 hover:ring-orange-400 transition-all"
                        onClick={() => selectMockImage(url)}
                        data-testid={`mock-image-${i}`}
                      >
                        <img src={url} alt={`Sample ${i + 1}`} className="w-full h-32 object-cover" />
                        <div className="absolute inset-0 bg-black/0 hover:bg-black/20 transition-colors flex items-center justify-center">
                          <span className="opacity-0 hover:opacity-100 text-white font-medium">Select</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-xl overflow-hidden">
                  <img src={imagePreview} alt="Satellite" className="w-full h-auto" />
                  
                  {/* Scanning Animation */}
                  {step === 2 && (
                    <div className="absolute inset-0 bg-black/30">
                      <div className="scan-line" style={{ animationDuration: '2s' }} />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 text-center">
                          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-orange-500" />
                          <p className="font-medium">Analyzing rooftop...</p>
                          <Progress value={scanProgress} className="w-48 mt-2" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Analysis Overlay */}
                  {step >= 3 && analysisResult && (
                    <div className="absolute inset-0 pointer-events-none">
                      {/* Simulated panel grid overlay */}
                      <div className="absolute top-1/4 left-1/4 right-1/4 bottom-1/4 border-2 border-orange-400 rounded opacity-50">
                        <div className="grid grid-cols-4 gap-1 p-2 h-full">
                          {Array(16).fill(0).map((_, i) => (
                            <div key={i} className="bg-blue-500/60 rounded-sm" />
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {step === 1 && (
                  <div className="flex gap-3">
                    <Button 
                      variant="outline" 
                      onClick={() => setImagePreview(null)}
                      data-testid="change-image-btn"
                    >
                      Change Image
                    </Button>
                    <Button 
                      className="flex-1 bg-orange-500 hover:bg-orange-600"
                      onClick={startScan}
                      data-testid="start-scan-btn"
                    >
                      <Scan className="w-4 h-4 mr-2" />
                      Start AI Scan
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Panel - Analysis & Form */}
        <div className="space-y-6">
          {/* Analysis Results */}
          {step >= 3 && analysisResult && (
            <Card className="border-orange-200 bg-orange-50/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-700">
                  <Zap className="w-5 h-5" />
                  AI Analysis Results
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <p className="text-sm text-slate-500">Usable Area</p>
                    <p className="text-2xl font-bold font-mono">{formatNumber(analysisResult.usable_area_sqm)} m²</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <p className="text-sm text-slate-500">Recommended Capacity</p>
                    <p className="text-2xl font-bold font-mono text-orange-600">{analysisResult.recommended_capacity_kw} kW</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <p className="text-sm text-slate-500">Panel Count</p>
                    <p className="text-2xl font-bold font-mono">{analysisResult.panel_count}</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-sm">
                    <p className="text-sm text-slate-500">Suitability Score</p>
                    <p className="text-2xl font-bold font-mono text-green-600">{analysisResult.suitability_score}/10</p>
                  </div>
                </div>

                {analysisResult.obstructions?.length > 0 && (
                  <div className="mt-4 p-3 bg-yellow-100 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                      <div>
                        <p className="font-medium text-yellow-800">Obstructions Detected</p>
                        <p className="text-sm text-yellow-700">{analysisResult.obstructions.join(', ')}</p>
                      </div>
                    </div>
                  </div>
                )}

                <Button 
                  className="w-full mt-4"
                  onClick={() => setStep(4)}
                  data-testid="proceed-to-save-btn"
                >
                  Proceed to Save Lead
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Lead Form */}
          {step >= 4 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Save className="w-5 h-5" />
                  Save as Lead
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 space-y-2">
                    <Label>Company Name *</Label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        placeholder="ABC Industries Pvt. Ltd."
                        value={leadForm.company_name}
                        onChange={(e) => setLeadForm({ ...leadForm, company_name: e.target.value })}
                        className="pl-10"
                        data-testid="company-name-input"
                      />
                    </div>
                  </div>
                  
                  <div className="col-span-2 space-y-2">
                    <Label>Address</Label>
                    <Textarea
                      placeholder="Industrial Area, Plot No. 123"
                      value={leadForm.address}
                      onChange={(e) => setLeadForm({ ...leadForm, address: e.target.value })}
                      data-testid="address-input"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>City *</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        placeholder="Mumbai"
                        value={leadForm.city}
                        onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                        className="pl-10"
                        data-testid="city-input"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>State</Label>
                    <Input
                      placeholder="Maharashtra"
                      value={leadForm.state}
                      onChange={(e) => setLeadForm({ ...leadForm, state: e.target.value })}
                      data-testid="state-input"
                    />
                  </div>
                  
                  <div className="col-span-2 space-y-2">
                    <Label>Owner/Director Name *</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        placeholder="Mr. Rajesh Kumar"
                        value={leadForm.owner_name}
                        onChange={(e) => setLeadForm({ ...leadForm, owner_name: e.target.value })}
                        className="pl-10"
                        data-testid="owner-name-input"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input
                      placeholder="+91 98765 43210"
                      value={leadForm.owner_phone}
                      onChange={(e) => setLeadForm({ ...leadForm, owner_phone: e.target.value })}
                      data-testid="phone-input"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      placeholder="owner@company.com"
                      value={leadForm.owner_email}
                      onChange={(e) => setLeadForm({ ...leadForm, owner_email: e.target.value })}
                      data-testid="email-input"
                    />
                  </div>
                </div>

                <Button 
                  className="w-full bg-orange-500 hover:bg-orange-600"
                  onClick={saveLead}
                  disabled={saving}
                  data-testid="save-lead-btn"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Lead to Database
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Initial Instructions */}
          {step === 1 && !imagePreview && (
            <Card>
              <CardHeader>
                <CardTitle>How it works</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-4">
                  <li className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-sm font-medium shrink-0">1</span>
                    <div>
                      <p className="font-medium">Upload Satellite Image</p>
                      <p className="text-sm text-slate-500">Upload an HD satellite image of an industrial rooftop</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-sm font-medium shrink-0">2</span>
                    <div>
                      <p className="font-medium">AI Analysis</p>
                      <p className="text-sm text-slate-500">Our AI analyzes the roof for solar potential</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-sm font-medium shrink-0">3</span>
                    <div>
                      <p className="font-medium">Add Business Data</p>
                      <p className="text-sm text-slate-500">Attach company and owner details to the analysis</p>
                    </div>
                  </li>
                  <li className="flex gap-3">
                    <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-sm font-medium shrink-0">4</span>
                    <div>
                      <p className="font-medium">Save to Database</p>
                      <p className="text-sm text-slate-500">Lead is saved and visible on the map view</p>
                    </div>
                  </li>
                </ol>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIScanner;
