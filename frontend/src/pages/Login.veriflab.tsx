import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Loader2, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Left Side - Illustration */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-12" 
           style={{ background: 'linear-gradient(135deg, #d4f1e8 0%, #c8ebe0 50%, #b8e5d8 100%)' }}>
        
        {/* Decorative Elements */}
        <div className="absolute top-20 left-20">
          <div className="w-16 h-16" style={{ 
            background: 'linear-gradient(135deg, #7dd3c0 0%, #5bc9b0 100%)', 
            borderRadius: '30% 70% 70% 30% / 30% 30% 70% 70%',
            opacity: 0.4
          }}></div>
        </div>
        
        <div className="absolute top-32 right-32">
          <div className="w-12 h-12" style={{ 
            background: 'linear-gradient(135deg, #ff9a76 0%, #ff7a59 100%)', 
            borderRadius: '50%',
            opacity: 0.3
          }}></div>
        </div>
        
        <div className="absolute top-52 right-64">
          <div className="w-8 h-8" style={{ 
            background: 'linear-gradient(135deg, #89cff0 0%, #6bb9e0 100%)', 
            borderRadius: '30%',
            opacity: 0.4
          }}></div>
        </div>
        
        <div className="absolute bottom-32 left-48">
          <div className="w-10 h-10" style={{ 
            background: 'linear-gradient(135deg, #ffd89b 0%, #ffc971 100%)', 
            borderRadius: '40% 60% 60% 40% / 60% 30% 70% 40%',
            opacity: 0.3
          }}></div>
        </div>
        
        <div className="absolute bottom-64 right-24">
          <div className="flex flex-col space-y-1">
            <div className="w-2 h-2 bg-teal-500 rounded-full opacity-40"></div>
            <div className="w-2 h-2 bg-teal-500 rounded-full opacity-40"></div>
            <div className="w-2 h-2 bg-teal-500 rounded-full opacity-40"></div>
          </div>
        </div>

        {/* Medical Team Illustration Container */}
        <div className="relative z-10 flex flex-col items-center">
          {/* Illustration Card */}
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl p-12 mb-8" style={{ maxWidth: '480px' }}>
            {/* Medical professionals illustration */}
            <div className="relative" style={{ width: '400px', height: '500px' }}>
              {/* Central doctor */}
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-20">
                <div className="w-32 h-48 relative">
                  {/* Head */}
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-16 h-20 bg-gradient-to-b from-[#ffdbcc] to-[#ffc9b3] rounded-t-full"></div>
                  {/* Hair */}
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-20 h-12 bg-gradient-to-br from-[#2c3e50] to-[#1a252f] rounded-t-full" style={{ marginLeft: '-2px' }}></div>
                  {/* Body - Scrubs */}
                  <div className="absolute top-16 left-1/2 transform -translate-x-1/2 w-24 h-32 bg-gradient-to-b from-[#4db8a8] to-[#3a9d8f] rounded-b-lg"></div>
                  {/* Stethoscope */}
                  <div className="absolute top-20 left-1/2 transform -translate-x-1/2 w-16 h-12 border-4 border-[#5dd5c3] rounded-b-full"></div>
                  {/* Arms crossed */}
                  <div className="absolute top-24 left-4 w-6 h-16 bg-gradient-to-b from-[#4db8a8] to-[#3a9d8f] rounded-lg transform -rotate-12"></div>
                  <div className="absolute top-24 right-4 w-6 h-16 bg-gradient-to-b from-[#4db8a8] to-[#3a9d8f] rounded-lg transform rotate-12"></div>
                </div>
              </div>

              {/* Left nurse */}
              <div className="absolute top-1/2 left-8 transform -translate-y-1/2 z-10">
                <div className="w-28 h-44 relative">
                  {/* Head */}
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-14 h-18 bg-gradient-to-b from-[#ffdbcc] to-[#ffc9b3] rounded-t-full"></div>
                  {/* Hair */}
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-16 h-16 bg-gradient-to-br from-[#2c3e50] to-[#1a252f] rounded-full"></div>
                  {/* Ponytail */}
                  <div className="absolute top-8 left-0 w-8 h-20 bg-gradient-to-b from-[#2c3e50] to-[#1a252f] rounded-full transform -rotate-45"></div>
                  {/* Body - Scrubs */}
                  <div className="absolute top-14 left-1/2 transform -translate-x-1/2 w-20 h-30 bg-gradient-to-b from-[#4db8a8] to-[#3a9d8f] rounded-b-lg"></div>
                  {/* Clipboard */}
                  <div className="absolute top-20 right-0 w-8 h-12 bg-gradient-to-b from-[#34495e] to-[#2c3e50] rounded"></div>
                </div>
              </div>

              {/* Right nurse */}
              <div className="absolute top-1/2 right-8 transform -translate-y-1/2 z-10">
                <div className="w-28 h-44 relative">
                  {/* Head */}
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-14 h-18 bg-gradient-to-b from-[#ffdbcc] to-[#ffc9b3] rounded-t-full"></div>
                  {/* Hair */}
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-16 h-16 bg-gradient-to-br from-[#2c3e50] to-[#1a252f] rounded-full"></div>
                  {/* Ponytail */}
                  <div className="absolute top-8 right-0 w-8 h-20 bg-gradient-to-b from-[#2c3e50] to-[#1a252f] rounded-full transform rotate-45"></div>
                  {/* Body - Scrubs */}
                  <div className="absolute top-14 left-1/2 transform -translate-x-1/2 w-20 h-30 bg-gradient-to-b from-[#4db8a8] to-[#3a9d8f] rounded-b-lg"></div>
                  {/* Tablet */}
                  <div className="absolute top-20 left-0 w-10 h-14 bg-gradient-to-b from-[#34495e] to-[#2c3e50] rounded"></div>
                  {/* Red cross badge */}
                  <div className="absolute top-16 right-2 w-6 h-6 bg-white rounded-full flex items-center justify-center">
                    <div className="w-4 h-1 bg-red-500 absolute"></div>
                    <div className="w-1 h-4 bg-red-500 absolute"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Welcome Text */}
          <div className="text-center max-w-lg">
            <h2 className="text-3xl font-bold text-gray-800 mb-3">Welcome Back</h2>
            <p className="text-gray-600">
              AI-powered compliance platform for managing medical event<br />
              sponsorship declarations
            </p>
            <div className="mt-6 text-sm text-gray-500">
              © 2025 HeadsApp - All rights reserved
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 lg:w-1/2 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          {/* Header with Logo */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg">
              <Shield className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-800">VerifLab</h1>
            <p className="text-sm text-gray-500">by HeadsApp</p>
          </div>

          {/* Sign In Form */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Sign In</h2>
            <p className="text-gray-600 text-sm">Enter your credentials to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-gray-700 font-medium">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className="h-12 px-4 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-gray-700 font-medium">
                  Password
                </Label>
                <Link
                  to="/forgot-password"
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="h-12 px-4 pr-12 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-medium text-base rounded-lg shadow-lg hover:shadow-xl transition-all"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                'LOGIN'
              )}
            </Button>
          </form>

          {/* Quick Access Demo Section */}
          <div className="mt-8 pt-8 border-t border-gray-200">
            <p className="text-center text-sm text-gray-500 mb-4">QUICK ACCESS — DEMO</p>
            <div className="flex justify-center gap-4">
              <button className="flex flex-col items-center p-4 rounded-lg hover:bg-blue-50 transition-colors">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-2">
                  <span className="text-xl">🔬</span>
                </div>
                <span className="text-xs text-gray-600 font-medium">Laboratory</span>
              </button>
              <button className="flex flex-col items-center p-4 rounded-lg hover:bg-blue-50 transition-colors">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-2">
                  <span className="text-xl">👤</span>
                </div>
                <span className="text-xs text-gray-600 font-medium">Participant</span>
              </button>
              <button className="flex flex-col items-center p-4 rounded-lg hover:bg-blue-50 transition-colors">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-2">
                  <span className="text-xl">📊</span>
                </div>
                <span className="text-xs text-gray-600 font-medium">Admin</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
