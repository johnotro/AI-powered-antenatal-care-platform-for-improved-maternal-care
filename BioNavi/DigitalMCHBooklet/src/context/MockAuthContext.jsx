import { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react'
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged 
} from 'firebase/auth'
import { auth } from '../config/firebase'
import { 
  getMotherByEmail, 
  getMotherByPatientId,
  getChildProfile
} from '../services/firebaseService'

const MockAuthContext = createContext(null)

export function MockAuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const storedRole = localStorage.getItem('userRole')
          const storedChildSession = localStorage.getItem('childSession')

          if (storedRole === 'child' && storedChildSession) {
            try {
              const parsedSession = JSON.parse(storedChildSession)
              if (parsedSession?.childId) {
                const childDoc = await getChildProfile(parsedSession.childId)
                if (childDoc && childDoc.profile) {
                  setUser({
                    role: 'child',
                    profile: { ...childDoc.profile, childId: childDoc.profile.childId || parsedSession.childId },
                    childId: childDoc.id,
                    firebaseUser
                  })
                  setLoading(false)
                  return
                }
              }
            } catch (childRestoreError) {
              console.error('Error restoring child session:', childRestoreError)
              localStorage.removeItem('childSession')
              localStorage.removeItem('userRole')
            }
          }

          // Default to mother authentication
          const motherProfile = await getMotherByEmail(firebaseUser.email)
          if (motherProfile) {
            setUser({ 
              role: 'mother', 
              profile: motherProfile.profile,
              firebaseUser,
              motherId: motherProfile.id
            })
          } else {
            setUser({ firebaseUser })
          }
        } catch (error) {
          console.error('Error fetching user profile:', error)
          setUser({ firebaseUser })
        }
      } else {
        try {
          const storedChildSession = localStorage.getItem('childSession')
          if (storedChildSession) {
            const parsedSession = JSON.parse(storedChildSession)
            if (parsedSession?.childId) {
              const childDoc = await getChildProfile(parsedSession.childId)
              if (childDoc && childDoc.profile) {
                setUser({
                  role: 'child',
                  profile: { ...childDoc.profile, childId: childDoc.profile.childId || parsedSession.childId },
                  childId: childDoc.id
                })
                setLoading(false)
                return
              }
            }
            localStorage.removeItem('childSession')
          }
          setUser(null)
        } catch (error) {
          console.error('Error restoring child session:', error)
          setUser(null)
          localStorage.removeItem('childSession')
        }
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const loginMother = useCallback(async (identifier, password) => {
    if (!identifier || !password) return false
    
    try {
      // Check if identifier is email or phone/patient ID
      const isEmail = identifier.includes('@')
      
      let email = identifier
      if (!isEmail) {
        // If it's a patient ID or phone, we need to find the email first
        // For now, we'll try to find by patient ID
        const motherProfile = await getMotherByPatientId(identifier)
        if (motherProfile && motherProfile.profile?.email) {
          email = motherProfile.profile.email
        } else {
          // If not found, try as email anyway (might be phone number stored as email)
          email = identifier
        }
      }

      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const firebaseUser = userCredential.user

      // Fetch mother profile
      const motherProfile = await getMotherByEmail(firebaseUser.email)
      if (motherProfile) {
        setUser({ 
          role: 'mother', 
          profile: motherProfile.profile,
          firebaseUser,
          motherId: motherProfile.id
        })
        return true
      }
      
      return false
    } catch (error) {
      console.error('Login error:', error)
      return false
    }
  }, [])

  const loginChild = useCallback(async (childId) => {
    const trimmedId = childId?.trim()
    if (!trimmedId) {
      return { success: false, error: 'Child record number is required.' }
    }
    
    try {
      const childDoc = await getChildProfile(trimmedId)
      if (!childDoc || !childDoc.profile) {
        return { success: false, error: 'Child record not found.' }
      }

      const normalizedProfile = {
        ...childDoc.profile,
        childId: childDoc.profile.childId || trimmedId
      }

      setUser({ 
        role: 'child', 
        profile: normalizedProfile,
        childId: childDoc.id
      })

      localStorage.setItem('childProfile', JSON.stringify(normalizedProfile))
      localStorage.setItem('userRole', 'child')
      localStorage.setItem('childSession', JSON.stringify({ childId: childDoc.id }))

      return { success: true, profile: { ...childDoc, profile: normalizedProfile } }
    } catch (error) {
      console.error('Child login error:', error)
      return { success: false, error: 'Unable to access child record. Please try again.' }
    }
  }, [])

  const registerMother = useCallback(async (email, password, motherData) => {
    try {
      // Create Firebase auth user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      const firebaseUser = userCredential.user

      // Save mother profile to Firestore
      const { saveMotherProfile } = await import('../services/firebaseService')
      await saveMotherProfile(firebaseUser.uid, {
        profile: {
          ...motherData,
          email: email
        }
      })

      // Set user state
      setUser({ 
        role: 'mother', 
        profile: { ...motherData, email },
        firebaseUser,
        motherId: firebaseUser.uid
      })

      return { success: true, userId: firebaseUser.uid }
    } catch (error) {
      console.error('Registration error:', error)
      throw error
    }
  }, [])

  const registerChild = useCallback(async (email, password, childData) => {
    try {
      // Create Firebase auth user
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      const firebaseUser = userCredential.user

      // Save child profile to Firestore
      const { saveChildProfile } = await import('../services/firebaseService')
      await saveChildProfile(firebaseUser.uid, {
        profile: {
          ...childData,
          email: email
        }
      })

      // Set user state
      setUser({ 
        role: 'child', 
        profile: { ...childData, email },
        firebaseUser,
        childId: firebaseUser.uid
      })

      return { success: true, userId: firebaseUser.uid }
    } catch (error) {
      console.error('Child registration error:', error)
      throw error
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await signOut(auth)
      setUser(null)
      localStorage.removeItem('childSession')
    } catch (error) {
      console.error('Logout error:', error)
    }
  }, [])

  const value = useMemo(() => ({ 
    user, 
    loading,
    loginMother, 
    loginChild, 
    registerMother,
    registerChild,
    logout 
  }), [user, loading, loginMother, loginChild, registerMother, registerChild, logout])
  
  return <MockAuthContext.Provider value={value}>{children}</MockAuthContext.Provider>
}

export function useMockAuth() {
  const context = useContext(MockAuthContext)
  if (!context) {
    throw new Error('useMockAuth must be used within a MockAuthProvider')
  }
  return context
}



