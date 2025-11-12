import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X, Home, HeartPulse, User, LogIn } from 'lucide-react'
import ThemeToggle from './ThemeToggle'

export default function Header() {
  const location = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  return (
    <nav className="bg-gradient-to-r from-[#3FBBC0] via-[#4ACED0] to-[#FF7B9C] shadow-lg fixed top-0 left-0 w-full z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
        <div className="flex items-center justify-between">
          {/* Logo / Brand */}
          <Link to="/" className="flex items-center gap-2 sm:gap-3 flex-shrink-0 group">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-lg group-hover:bg-white/30 transition-all duration-300">
              <HeartPulse className="text-white w-5 h-5 sm:w-6 sm:h-6" strokeWidth={2.5} />
            </div>
            <span className="hidden sm:inline font-heading font-semibold text-white text-sm sm:text-lg tracking-wide">
              Digital MCH
            </span>
            <span className="sm:hidden font-heading font-semibold text-white text-xs tracking-wide">
              MCH
            </span>
          </Link>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            <Link 
              to="/" 
              className={`flex items-center gap-2 font-body text-base transition-all duration-300 hover:scale-105 ${
                location.pathname === '/' 
                  ? 'text-white font-semibold' 
                  : 'text-white/90 hover:text-white'
              }`}
            >
              <Home size={18} />
              Home
            </Link>
            
            <Link 
              to="/about" 
              className="flex items-center gap-2 font-body text-base text-white/90 hover:text-white transition-all duration-300 hover:scale-105"
            >
              <User size={18} />
              About
            </Link>
            
            <Link 
              to="/features" 
              className="font-body text-base text-white/90 hover:text-white transition-all duration-300 hover:scale-105"
            >
              Features
            </Link>
            
            <Link 
              to="/contact" 
              className="font-body text-base text-white/90 hover:text-white transition-all duration-300 hover:scale-105"
            >
              Contact
            </Link>

            <ThemeToggle />
            
            <Link 
              to="/login" 
              className="flex items-center gap-2 bg-white text-[#FF7B9C] font-heading font-semibold px-4 py-2 rounded-lg shadow-lg hover:scale-105 hover:shadow-xl transition-all duration-300"
            >
              <LogIn size={18} className="inline" />
              Login
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-lg text-white hover:bg-white/20 active:bg-white/30 transition-all duration-300 min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-white/30 pt-4 animate-slide-in">
            <nav className="flex flex-col gap-2">
              <Link 
                to="/" 
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center gap-3 text-base font-medium transition-all duration-300 py-3 px-4 rounded-lg min-h-[44px] ${
                  location.pathname === '/' 
                    ? 'bg-white/20 text-white font-semibold' 
                    : 'text-white hover:bg-white/20'
                }`}
              >
                <Home size={18} />
                Home
              </Link>
              
              <Link 
                to="/about" 
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-3 text-base font-medium text-white transition-all duration-300 py-3 px-4 rounded-lg hover:bg-white/20 min-h-[44px]"
              >
                <User size={18} />
                About
              </Link>
              
              <Link 
                to="/features" 
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-base font-medium text-white transition-all duration-300 py-3 px-4 rounded-lg hover:bg-white/20 min-h-[44px]"
              >
                Features
              </Link>
              
              <Link 
                to="/contact" 
                onClick={() => setIsMobileMenuOpen(false)}
                className="text-base font-medium text-white transition-all duration-300 py-3 px-4 rounded-lg hover:bg-white/20 min-h-[44px]"
              >
                Contact
              </Link>
              
              <Link 
                to="/login" 
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 bg-white text-[#FF7B9C] font-heading font-semibold w-full py-3 text-base rounded-lg shadow-lg hover:scale-105 transition-all duration-300 min-h-[44px]"
              >
                <LogIn size={18} />
                Login
              </Link>
            </nav>
          </div>
        )}
      </div>
    </nav>
  )
}
