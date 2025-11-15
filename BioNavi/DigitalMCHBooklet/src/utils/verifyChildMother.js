/**
 * Utility function to verify child record and compare mother details
 * Can be called from browser console: 
 * import { verifyChildMother } from './src/utils/verifyChildMother.js'
 * await verifyChildMother('CH-1762914777446')
 */

import { getChildProfile, getChildByChildId, getMotherProfile, getMotherByPatientId } from '../services/firebaseService'

export async function verifyChildMother(childId) {
  console.log(`\n🔍 Checking child record: ${childId}\n`)
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  
  try {
    // First try to get child by document ID
    let child = await getChildProfile(childId)
    
    // If not found, try to search by childId (patient ID)
    if (!child) {
      console.log(`⚠️  Child not found by document ID, trying to search by childId field...`)
      child = await getChildByChildId(childId)
    }
    
    if (!child) {
      console.error(`❌ Child record not found: ${childId}`)
      return { success: false, error: 'Child not found' }
    }
    
    console.log('✅ Child record found:')
    console.log('  Document ID:', child.id)
    console.log('  Child ID:', child.profile?.childId || child.childId || 'N/A')
    console.log('  Name:', child.profile?.name || child.name || 'N/A')
    console.log('  Date of Birth:', child.profile?.dob || child.profile?.dateOfBirth || child.birthDetails?.dateOfBirth || 'N/A')
    console.log('  Gender:', child.profile?.sex || child.profile?.gender || 'N/A')
    console.log('\n📋 Mother Information in Child Record:')
    console.log('  Mother Patient ID:', child.profile?.motherId || child.profile?.motherRecordId || 'N/A')
    console.log('  Mother Name:', child.profile?.motherName || 'N/A')
    console.log('  Mother Phone:', child.profile?.motherPhone || 'N/A')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
    
    const motherPatientId = child.profile?.motherId || child.profile?.motherRecordId
    
    if (!motherPatientId) {
      console.error('❌ No mother ID found in child record')
      return { success: false, error: 'No mother ID in child record', child }
    }
    
    console.log(`🔍 Fetching mother record by Patient ID: ${motherPatientId}\n`)
    
    // Get mother record by patient ID
    let mother = await getMotherByPatientId(motherPatientId)
    
    // If not found by patient ID, try by Firebase document ID
    if (!mother) {
      console.log(`⚠️  Mother not found by Patient ID, trying Firebase document ID...`)
      mother = await getMotherProfile(motherPatientId)
    }
    
    if (!mother) {
      console.error(`❌ Mother record not found for ID: ${motherPatientId}`)
      return { success: false, error: 'Mother not found', child }
    }
    
    console.log('✅ Mother record found:')
    console.log('  Document ID:', mother.id)
    console.log('  Patient ID:', mother.profile?.id || 'N/A')
    console.log('  Name:', mother.profile?.name || 'N/A')
    console.log('  Email:', mother.profile?.email || 'N/A')
    console.log('  Phone:', mother.profile?.phone || mother.profile?.phoneNumber || 'N/A')
    console.log('  Date of Birth:', mother.profile?.dateOfBirth || 'N/A')
    console.log('  Address:', mother.profile?.address || 'N/A')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
    
    // Compare details
    console.log('📊 COMPARISON RESULTS:')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    
    const childMotherPatientId = child.profile?.motherId || child.profile?.motherRecordId
    const motherPatientIdFromRecord = mother.profile?.id
    
    const childMotherName = (child.profile?.motherName || '').trim().toLowerCase()
    const motherNameFromRecord = (mother.profile?.name || '').trim().toLowerCase()
    
    const childMotherPhone = (child.profile?.motherPhone || '').trim()
    const motherPhoneFromRecord = (mother.profile?.phone || mother.profile?.phoneNumber || '').trim()
    
    const comparisons = [
      {
        field: 'Mother Patient ID',
        childValue: childMotherPatientId,
        motherValue: motherPatientIdFromRecord,
        match: childMotherPatientId === motherPatientIdFromRecord
      },
      {
        field: 'Mother Name',
        childValue: child.profile?.motherName || 'N/A',
        motherValue: mother.profile?.name || 'N/A',
        match: childMotherName === motherNameFromRecord && childMotherName !== ''
      },
      {
        field: 'Mother Phone',
        childValue: child.profile?.motherPhone || 'N/A',
        motherValue: mother.profile?.phone || mother.profile?.phoneNumber || 'N/A',
        match: childMotherPhone === motherPhoneFromRecord && childMotherPhone !== ''
      }
    ]
    
    let allMatch = true
    comparisons.forEach(comp => {
      const status = comp.match ? '✅' : '❌'
      const matchText = comp.match ? 'MATCH' : 'MISMATCH'
      console.log(`  ${status} ${comp.field}: ${matchText}`)
      if (comp.childValue && comp.childValue !== 'N/A') {
        console.log(`     Child record:    "${comp.childValue}"`)
      }
      if (comp.motherValue && comp.motherValue !== 'N/A') {
        console.log(`     Mother record:   "${comp.motherValue}"`)
      }
      if (!comp.match) {
        allMatch = false
      }
      console.log('')
    })
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
    
    if (allMatch) {
      console.log('✅ All mother details MATCH between child and mother records!')
    } else {
      console.log('⚠️  Some mother details DO NOT MATCH between records.')
      console.log('   Please verify and update the records if needed.')
    }
    
    console.log('\n')
    
    return {
      success: true,
      child,
      mother,
      matches: comparisons.reduce((acc, comp) => {
        acc[comp.field] = {
          match: comp.match,
          childValue: comp.childValue,
          motherValue: comp.motherValue
        }
        return acc
      }, {}),
      allMatch
    }
    
  } catch (error) {
    console.error('❌ Error verifying records:', error)
    return { success: false, error: error.message }
  }
}

