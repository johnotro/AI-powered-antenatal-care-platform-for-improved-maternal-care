import { createContext, useState, useContext, useEffect, useMemo, useCallback } from "react";

const UserContext = createContext();

export function UserProvider({ children }) {
  const [role, setRole] = useState("guest"); // guest | doctor | mother
  const [currentDoctor, setCurrentDoctor] = useState(null);
  const [motherProfile, setMotherProfile] = useState({
    name: "Mary Wanjiru",
    patientId: "MCH-2025-001",
    age: 28,
    nextVisit: "2025-11-20",
    visitsCompleted: 3,
  });
  const [childProfile, setChildProfileState] = useState(null);

  // Computed value: isReadOnly is true when role is "mother" or "guest"
  const isReadOnly = useMemo(() => role === "mother" || role === "guest", [role]);

  // Helper functions for testing/debugging
  const loginAsMother = useCallback(() => {
    setRole("mother");
    localStorage.setItem('userRole', 'mother');
    // Load mother profile from localStorage if available
    const storedProfile = localStorage.getItem('motherProfile');
    if (storedProfile) {
      try {
        setMotherProfile(JSON.parse(storedProfile));
      } catch (err) {
        console.error('Error parsing stored mother profile:', err);
      }
    }
  }, []);

  const loginAsChild = useCallback(() => {
    setRole("child");
    localStorage.setItem('userRole', 'child');
    const storedProfile = localStorage.getItem('childProfile');
    if (storedProfile) {
      try {
        setChildProfileState(JSON.parse(storedProfile));
      } catch (err) {
        console.error('Error parsing stored child profile:', err);
      }
    }
  }, []);

  const loginAsDoctor = useCallback(() => {
    setRole("doctor");
    localStorage.setItem('userRole', 'doctor');
    // Load doctor from localStorage if available
    const storedDoctor = localStorage.getItem('currentDoctor');
    if (storedDoctor) {
      try {
        setCurrentDoctor(JSON.parse(storedDoctor));
      } catch (err) {
        console.error('Error parsing stored doctor:', err);
      }
    }
  }, []);

  const logout = () => {
    setRole("guest");
    setCurrentDoctor(null);
    setMotherProfile({
      name: "Mary Wanjiru",
      patientId: "MCH-2025-001",
      age: 28,
      nextVisit: "2025-11-20",
      visitsCompleted: 3,
    });
    setChildProfileState(null);
    localStorage.removeItem('currentDoctor');
    localStorage.removeItem('userRole');
    localStorage.removeItem('motherProfile');
    localStorage.removeItem('childProfile');
    localStorage.removeItem('childSession');
  };

  // Load doctor and profile data from localStorage on mount
  useEffect(() => {
    const storedDoctor = localStorage.getItem('currentDoctor');
    if (storedDoctor) {
      try {
        setCurrentDoctor(JSON.parse(storedDoctor));
        setRole('doctor');
      } catch (err) {
        console.error('Error parsing stored doctor:', err);
      }
    }

    const storedMotherProfile = localStorage.getItem('motherProfile');
    if (storedMotherProfile) {
      try {
        setMotherProfile(JSON.parse(storedMotherProfile));
      } catch (err) {
        console.error('Error parsing stored mother profile:', err);
      }
    }

    const storedChildProfile = localStorage.getItem('childProfile');
    if (storedChildProfile) {
      try {
        setChildProfileState(JSON.parse(storedChildProfile));
      } catch (err) {
        console.error('Error parsing stored child profile:', err);
      }
    }
  }, []);

  // Save doctor to localStorage whenever it changes
  useEffect(() => {
    if (currentDoctor) {
      localStorage.setItem('currentDoctor', JSON.stringify(currentDoctor));
    } else {
      localStorage.removeItem('currentDoctor');
    }
  }, [currentDoctor]);

  return (
    <UserContext.Provider
      value={{
        role,
        setRole,
        isReadOnly,
        loginAsMother,
        loginAsChild,
        loginAsDoctor,
        logout,
        currentDoctor,
        setCurrentDoctor,
        motherProfile,
        setMotherProfile,
        childProfile,
        setChildProfile: (profile) => {
          setChildProfileState(profile);
          if (profile) {
            localStorage.setItem('childProfile', JSON.stringify(profile));
          } else {
            localStorage.removeItem('childProfile');
          }
        },
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export const useUser = () => useContext(UserContext);

