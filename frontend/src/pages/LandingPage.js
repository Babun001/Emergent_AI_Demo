import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Sun, Zap, Users, BarChart3, Shield, ArrowRight, CheckCircle } from 'lucide-react';

const LandingPage = () => {
  const features = [
    {
      icon: <Sun className="w-6 h-6" />,
      title: 'AI Roof Scanner',
      description: 'Instantly analyze satellite images to identify optimal rooftop solar installations with AI-powered precision.',
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Partner Network',
      description: 'Connect with verified sales partners, engineers, and vendors across the solar industry.',
    },
    {
      icon: <BarChart3 className="w-6 h-6" />,
      title: 'Smart CRM',
      description: 'Track leads, generate estimates, manage procurement, and monitor your entire sales pipeline.',
    },
    {
      icon: <Zap className="w-6 h-6" />,
      title: 'Engineering Tools',
      description: 'Design optimized solar plants with automatic BOMs, SLDs, and technical specifications.',
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: 'Quality Control',
      description: 'Vendor ratings, product quality tracking, and supervised installations for excellence.',
    },
  ];

  const stats = [
    { value: '500+', label: 'MW Designed' },
    { value: '1000+', label: 'Projects' },
    { value: '200+', label: 'Partners' },
    { value: '98%', label: 'Satisfaction' },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center">
                <Sun className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>Solstice</span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/login">
                <Button variant="ghost" data-testid="login-nav-btn">Log in</Button>
              </Link>
              <Link to="/register">
                <Button className="bg-slate-900 hover:bg-slate-800" data-testid="get-started-nav-btn">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-12 gradient-hero">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-orange-100 text-orange-700 text-sm font-medium">
                <Zap className="w-4 h-4" />
                Powering India's Solar Revolution
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 tracking-tight leading-tight" style={{ fontFamily: 'Manrope' }}>
                The Complete Solar 
                <span className="text-gradient"> Rooftop Platform</span>
              </h1>
              <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
                From AI-powered roof analysis to project completion—Solstice connects every stakeholder in the commercial and industrial solar industry.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to="/register">
                  <Button size="lg" className="bg-slate-900 hover:bg-slate-800 h-12 px-8" data-testid="hero-get-started-btn">
                    Start Free Trial
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>
                <Button size="lg" variant="outline" className="h-12 px-8" data-testid="hero-demo-btn">
                  Watch Demo
                </Button>
              </div>
              <div className="flex items-center gap-6 pt-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <CheckCircle key={i} className="w-5 h-5 text-green-500" />
                ))}
                <span className="text-sm text-slate-500">Trusted by 200+ solar companies</span>
              </div>
            </div>
            <div className="relative">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img 
                  src="https://images.pexels.com/photos/9875418/pexels-photo-9875418.jpeg" 
                  alt="Solar Installation" 
                  className="w-full h-auto"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 to-transparent"></div>
              </div>
              {/* Floating stats card */}
              <div className="absolute -bottom-6 -left-6 bg-white rounded-xl shadow-lg p-4 border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                    <BarChart3 className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-slate-900">32%</div>
                    <div className="text-sm text-slate-500">Avg. ROI Increase</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-4xl font-bold text-white mb-2" style={{ fontFamily: 'Manrope' }}>{stat.value}</div>
                <div className="text-slate-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-semibold text-slate-900 mb-4" style={{ fontFamily: 'Manrope' }}>
              Everything You Need in One Platform
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Three powerful modules working together seamlessly—Lead Generation, CRM & Procurement, and Engineering Design.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="group p-8 rounded-2xl border border-slate-200 hover:border-orange-200 hover:shadow-lg transition-all duration-300 bg-white"
              >
                <div className="w-14 h-14 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 mb-6 group-hover:bg-orange-500 group-hover:text-white transition-colors">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-3" style={{ fontFamily: 'Manrope' }}>{feature.title}</h3>
                <p className="text-slate-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-12 bg-slate-900">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-semibold text-white mb-6" style={{ fontFamily: 'Manrope' }}>
            Ready to Transform Your Solar Business?
          </h2>
          <p className="text-lg text-slate-300 mb-8">
            Join hundreds of solar companies already using Solstice to streamline operations and close more deals.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/register">
              <Button size="lg" className="bg-orange-500 hover:bg-orange-600 h-12 px-8" data-testid="cta-start-btn">
                Start Your Free Trial
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="h-12 px-8 border-slate-600 text-white hover:bg-slate-800" data-testid="cta-contact-btn">
              Contact Sales
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 lg:px-12 border-t border-slate-200">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center">
                <Sun className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-slate-900" style={{ fontFamily: 'Manrope' }}>Solstice</span>
            </div>
            <div className="text-sm text-slate-500">
              © 2025 Solstice Solar Platform. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
