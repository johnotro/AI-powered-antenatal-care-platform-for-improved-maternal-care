import Header from '../components/Header'
import Footer from '../components/Footer'
import PregnantIcon from '../components/PregnantIcon'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FileText, LineChart, Calendar, Syringe, Shield } from 'lucide-react'

export default function Home() {
  const features = [
    {
      icon: FileText,
      title: 'Health Records',
      description: 'Digital access to all your maternal and child health records, including ANC visits, delivery notes, and medical history.',
      color: 'from-[#0891B2] to-[#0891B2]/80'
    },
    {
      icon: LineChart,
      title: 'Growth Tracking',
      description: 'Visual growth charts and milestones tracking to monitor your child\'s development over time.',
      color: 'from-[#EC4899] to-[#EC4899]/80'
    },
    {
      icon: Calendar,
      title: 'Appointments',
      description: 'Schedule and manage your ANC visits and child checkups with automated reminders.',
      color: 'from-[#F97316] to-[#F97316]/80'
    },
    {
      icon: Syringe,
      title: 'Immunizations',
      description: 'Complete immunization schedule tracking with due dates and completion status.',
      color: 'from-[#0891B2] to-[#0891B2]/80'
    },
    {
      icon: Shield,
      title: 'Preventive Care',
      description: 'Access to preventive services, PMTCT records, and family planning information.',
      color: 'from-[#EC4899] to-[#EC4899]/80'
    },
    {
      icon: PregnantIcon,
      title: 'Postnatal Care',
      description: 'Comprehensive postnatal care tracking for both mother and child health monitoring.',
      color: 'from-[#F97316] to-[#F97316]/80'
    }
  ]

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-teal-100 via-pink-50 to-white dark:from-teal-950 dark:via-pink-950 dark:to-gray-900">
      <Header />
      <main className="flex-1 pt-20">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-20 min-h-[70vh] flex flex-col justify-center items-center text-center">
          <motion.div 
            initial={{ opacity: 0, y: 30 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.8 }}
            className="max-w-4xl mx-auto"
          >
            {/* Main Icon */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }} 
              animate={{ opacity: 1, scale: 1 }} 
              transition={{ duration: 0.8, delay: 0.2 }}
              className="mb-8"
            >
              <div className="inline-flex items-center justify-center w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-br from-[#0891B2] via-[#EC4899] to-[#F97316] shadow-2xl">
                <PregnantIcon className="text-white" size={48} strokeWidth={2.5} />
              </div>
            </motion.div>
            
            {/* Main Heading */}
            <motion.h1 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ duration: 0.8, delay: 0.3 }}
              className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-6"
            >
              <span className="bg-gradient-to-r from-[#0891B2] via-[#EC4899] to-[#F97316] bg-clip-text text-transparent dark:text-white dark:bg-none">
                AI Powered antenatal care platform for improved maternal care
              </span>
            </motion.h1>
            
            {/* Subheading */}
            <motion.p 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-lg sm:text-xl md:text-2xl mb-8 sm:mb-12 text-gray-700 dark:text-gray-300 max-w-3xl mx-auto leading-relaxed"
            >
              Track ANC visits, delivery, and your baby's growth digitally. 
              <br className="hidden sm:block" />
              Improve continuity of care and health outcomes with comprehensive digital health records.
            </motion.p>
            
            {/* CTA Buttons */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }} 
              animate={{ opacity: 1, y: 0 }} 
              transition={{ duration: 0.8, delay: 0.5 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 w-full"
            >
              <Link 
                to="/login?tab=mother" 
                className="group px-8 py-4 bg-gradient-to-r from-[#0891B2] to-[#0891B2]/80 text-white rounded-2xl flex items-center justify-center gap-3 text-lg font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 w-full sm:w-auto min-w-[240px]"
              >
                <PregnantIcon size={24} className="group-hover:scale-110 transition-transform" />
                Login as Mother
              </Link>
              <Link 
                to="/login?tab=child" 
                className="group px-8 py-4 bg-gradient-to-r from-[#EC4899] to-[#EC4899]/80 text-white rounded-2xl flex items-center justify-center gap-3 text-lg font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 w-full sm:w-auto min-w-[240px]"
              >
                <Shield size={24} className="group-hover:scale-110 transition-transform" />
                Child Records
              </Link>
            </motion.div>
          </motion.div>
        </section>

        {/* Features Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-24">
          <motion.div 
            initial={{ opacity: 0, y: 30 }} 
            whileInView={{ opacity: 1, y: 0 }} 
            viewport={{ once: true }} 
            transition={{ duration: 0.8 }}
            className="text-center mb-12 sm:mb-16"
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-800 dark:text-gray-100 mb-4 sm:mb-6">
              <span className="bg-gradient-to-r from-[#0891B2] via-[#EC4899] to-[#F97316] bg-clip-text text-transparent dark:text-white dark:bg-none">
                Key Features
              </span>
            </h2>
            <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Comprehensive digital health management for mothers and children
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm p-8 rounded-3xl border border-white/50 dark:border-gray-700/50 shadow-lg hover:shadow-2xl transition-all duration-300 group hover:-translate-y-2"
                >
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 group-hover:scale-110 rotate-6 transition-all duration-300 shadow-lg`}>
                    <Icon className="text-white" size={32} strokeWidth={2} />
                  </div>
                  <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-3">{feature.title}</h3>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{feature.description}</p>
                </motion.div>
              )
            })}
          </div>
        </section>

        {/* About Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-24">
          <motion.div 
            initial={{ opacity: 0, y: 30 }} 
            whileInView={{ opacity: 1, y: 0 }} 
            viewport={{ once: true }} 
            transition={{ duration: 0.8 }}
            className="bg-white/60 dark:bg-gray-800/60 backdrop-blur-sm p-8 sm:p-12 md:p-16 rounded-3xl border border-white/50 dark:border-gray-700/50 shadow-xl max-w-5xl mx-auto"
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-800 dark:text-gray-100 mb-6 sm:mb-8 text-center">
              <span className="bg-gradient-to-r from-[#0891B2] via-[#EC4899] to-[#F97316] bg-clip-text text-transparent dark:text-white dark:bg-none">
                About
              </span>
            </h2>
            <div className="space-y-6 text-center">
              <p className="text-lg sm:text-xl text-gray-700 dark:text-gray-300 leading-relaxed">
                This system digitizes key sections of the Kenyan MCH Handbook (2016) for mothers and children, 
                providing easy access to ANC records, delivery details, growth monitoring, and immunization schedules.
              </p>
              <p className="text-lg sm:text-xl text-gray-700 dark:text-gray-300 leading-relaxed">
                Our platform aims to improve continuity of care and health outcomes by making health records 
                accessible, trackable, and shareable across healthcare providers.
              </p>
            </div>
          </motion.div>
        </section>

        {/* CTA Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 md:py-24">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            whileInView={{ opacity: 1, scale: 1 }} 
            viewport={{ once: true }} 
            transition={{ duration: 0.8 }}
            className="bg-gradient-to-br from-[#0891B2]/20 via-[#EC4899]/20 to-[#F97316]/20 backdrop-blur-sm p-10 sm:p-14 md:p-18 text-center max-w-4xl mx-auto rounded-3xl border-2 border-white/50 dark:border-gray-700/50 shadow-2xl"
          >
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-gray-800 dark:text-gray-100 mb-6 sm:mb-8">
              <span className="bg-gradient-to-r from-[#0891B2] via-[#EC4899] to-[#F97316] bg-clip-text text-transparent dark:text-white dark:bg-none">
                Ready to Get Started?
              </span>
            </h2>
            <p className="text-xl sm:text-2xl text-gray-700 dark:text-gray-300 mb-10 sm:mb-12 leading-relaxed">
              Access your digital health records and start tracking your maternal and child health journey today.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
              <Link 
                to="/login?tab=mother" 
                className="group px-8 py-4 bg-gradient-to-r from-[#0891B2] to-[#0891B2]/80 text-white rounded-2xl flex items-center justify-center gap-3 text-lg font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 w-full sm:w-auto min-w-[240px]"
              >
                <PregnantIcon size={24} className="group-hover:scale-110 transition-transform" />
                Login as Mother
              </Link>
              <Link 
                to="/login?tab=child" 
                className="group px-8 py-4 bg-gradient-to-r from-[#EC4899] to-[#EC4899]/80 text-white rounded-2xl flex items-center justify-center gap-3 text-lg font-semibold shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105 w-full sm:w-auto min-w-[240px]"
              >
                <Shield size={24} className="group-hover:scale-110 transition-transform" />
                Access Child Records
              </Link>
            </div>
          </motion.div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
