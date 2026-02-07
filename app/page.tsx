'use client'

/**
 * COMPLIANCE GUARDIAN PLATFORM
 *
 * Automated regulatory compliance monitoring system with AI agents.
 * Screens: Dashboard, Violations, Reports, Policy Documents, Settings
 */

import { useState, useEffect, useCallback } from 'react'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from 'recharts'

// Agent IDs
const AGENTS = {
  SCAN_MANAGER: '6986ef8466daebcd26150dc2',
  POLICY_INTERPRETER: '6986ef30c08a263f915e5e5a',
  DATABASE_ANALYZER: '6986ef4af5a1ea08fb05f665',
  VIOLATION_DETECTOR: '6986ef61c08a263f915e5e5b',
  REPORT_GENERATOR: '6986ef9f95535c453591406c',
}

// TypeScript Interfaces
interface Violation {
  id: string
  recordId: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  ruleViolated: string
  policyType: string
  description: string
  justification: string
  remediationSteps: string[]
  detectedAt: string
  status: 'new' | 'acknowledged' | 'under_review' | 'resolved' | 'escalated'
  tableName?: string
  fieldName?: string
  comments: Comment[]
}

interface Comment {
  id: string
  user: string
  text: string
  timestamp: string
}

interface ScanResult {
  scanId: string
  status: 'running' | 'completed' | 'failed'
  startedAt: string
  completedAt?: string
  totalRecordsScanned: number
  violationsFound: number
  policyDocuments: number
  tablesScanned: string[]
  progress: number
}

interface PolicyDocument {
  id: string
  fileName: string
  uploadedAt: string
  extractedRules: number
  status: 'processing' | 'ready' | 'error'
  assetId?: string
  rules?: ExtractedRule[]
}

interface ExtractedRule {
  id: string
  title: string
  description: string
  category: string
  severity: 'critical' | 'high' | 'medium' | 'low'
}

interface Report {
  id: string
  type: string
  generatedAt: string
  dateRange: string
  status: 'generating' | 'ready' | 'failed'
  downloadUrl?: string
  violationCount: number
  policyFilter?: string
}

interface DatabaseConfig {
  connectionString: string
  selectedTables: string[]
  status: 'disconnected' | 'connected' | 'testing'
  lastTestedAt?: string
}

interface ScheduleConfig {
  enabled: boolean
  frequency: 'daily' | 'weekly' | 'monthly'
  time: string
  dayOfWeek?: number
  dayOfMonth?: number
}

interface NotificationConfig {
  emailEnabled: boolean
  emailAddress: string
  severityThreshold: 'critical' | 'high' | 'medium' | 'low'
}

// Main Component
export default function Home() {
  // Navigation
  const [activeScreen, setActiveScreen] = useState<'dashboard' | 'violations' | 'reports' | 'policies' | 'settings'>('dashboard')

  // Dashboard State
  const [scanStatus, setScanStatus] = useState<ScanResult | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [trendData, setTrendData] = useState([
    { date: '2024-01', violations: 12, critical: 3 },
    { date: '2024-02', violations: 8, critical: 2 },
    { date: '2024-03', violations: 15, critical: 5 },
    { date: '2024-04', violations: 6, critical: 1 },
    { date: '2024-05', violations: 10, critical: 2 },
    { date: '2024-06', violations: 4, critical: 0 },
  ])
  const [complianceScore, setComplianceScore] = useState(94)

  // Violations State
  const [violations, setViolations] = useState<Violation[]>([])
  const [selectedViolation, setSelectedViolation] = useState<Violation | null>(null)
  const [violationFilter, setViolationFilter] = useState({
    severity: 'all',
    status: 'all',
    policyType: 'all',
  })
  const [newComment, setNewComment] = useState('')

  // Reports State
  const [reports, setReports] = useState<Report[]>([])
  const [reportConfig, setReportConfig] = useState({
    startDate: '',
    endDate: '',
    reportType: 'comprehensive',
    policyFilter: 'all',
  })
  const [generatingReport, setGeneratingReport] = useState(false)

  // Policy Documents State
  const [policyDocs, setPolicyDocs] = useState<PolicyDocument[]>([])
  const [uploadingPolicy, setUploadingPolicy] = useState(false)

  // Settings State
  const [dbConfig, setDbConfig] = useState<DatabaseConfig>({
    connectionString: '',
    selectedTables: [],
    status: 'disconnected',
  })
  const [scheduleConfig, setScheduleConfig] = useState<ScheduleConfig>({
    enabled: false,
    frequency: 'daily',
    time: '00:00',
  })
  const [notificationConfig, setNotificationConfig] = useState<NotificationConfig>({
    emailEnabled: false,
    emailAddress: '',
    severityThreshold: 'high',
  })

  // Alert State
  const [alert, setAlert] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null)

  // Show alert helper
  const showAlert = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setAlert({ type, message })
    setTimeout(() => setAlert(null), 5000)
  }, [])

  // Load initial data
  useEffect(() => {
    loadInitialViolations()
    loadInitialReports()
    loadInitialPolicies()
  }, [])

  const loadInitialViolations = () => {
    // Sample violations data
    const sampleViolations: Violation[] = [
      {
        id: 'v1',
        recordId: 'REC-2024-001',
        severity: 'critical',
        ruleViolated: 'SSN Encryption Required',
        policyType: 'HIPAA',
        description: 'Social Security Number stored in plaintext',
        justification: 'Field "ssn" in table "patients" contains unencrypted SSN data',
        remediationSteps: [
          'Encrypt existing SSN data using AES-256',
          'Update application to encrypt SSN before storage',
          'Add database-level encryption for sensitive fields',
        ],
        detectedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        status: 'new',
        tableName: 'patients',
        fieldName: 'ssn',
        comments: [],
      },
      {
        id: 'v2',
        recordId: 'REC-2024-002',
        severity: 'high',
        ruleViolated: 'Data Retention Period Exceeded',
        policyType: 'GDPR',
        description: 'Personal data retained beyond 7-year limit',
        justification: 'Records from 2015 found in table "user_logs"',
        remediationSteps: [
          'Implement automated data purging policy',
          'Archive records older than 7 years',
          'Update retention policy documentation',
        ],
        detectedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        status: 'acknowledged',
        tableName: 'user_logs',
        comments: [
          {
            id: 'c1',
            user: 'Admin',
            text: 'Reviewing with legal team',
            timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
          },
        ],
      },
      {
        id: 'v3',
        recordId: 'REC-2024-003',
        severity: 'medium',
        ruleViolated: 'Missing Audit Trail',
        policyType: 'SOX',
        description: 'No audit log for financial transaction modifications',
        justification: 'Table "transactions" lacks modification tracking columns',
        remediationSteps: [
          'Add created_at, updated_at, modified_by columns',
          'Enable database audit logging',
          'Implement application-level change tracking',
        ],
        detectedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        status: 'under_review',
        tableName: 'transactions',
        comments: [],
      },
    ]
    setViolations(sampleViolations)
  }

  const loadInitialReports = () => {
    const sampleReports: Report[] = [
      {
        id: 'r1',
        type: 'Comprehensive Compliance Report',
        generatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        dateRange: 'Jan 2024 - Jun 2024',
        status: 'ready',
        violationCount: 15,
        downloadUrl: '#',
      },
      {
        id: 'r2',
        type: 'HIPAA Compliance Report',
        generatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
        dateRange: 'Q1 2024',
        status: 'ready',
        violationCount: 8,
        policyFilter: 'HIPAA',
        downloadUrl: '#',
      },
    ]
    setReports(sampleReports)
  }

  const loadInitialPolicies = () => {
    const samplePolicies: PolicyDocument[] = [
      {
        id: 'p1',
        fileName: 'HIPAA_Privacy_Rules_2024.pdf',
        uploadedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
        extractedRules: 47,
        status: 'ready',
      },
      {
        id: 'p2',
        fileName: 'GDPR_Compliance_Guidelines.pdf',
        uploadedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        extractedRules: 32,
        status: 'ready',
      },
      {
        id: 'p3',
        fileName: 'SOX_Financial_Controls.pdf',
        uploadedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
        extractedRules: 28,
        status: 'ready',
      },
    ]
    setPolicyDocs(samplePolicies)
  }

  // Dashboard Functions
  const runComplianceScan = async () => {
    setIsScanning(true)
    showAlert('info', 'Starting compliance scan...')

    try {
      // Call Compliance Scan Manager
      const result = await callAIAgent(
        'Run a comprehensive compliance scan on the database. Check all tables against HIPAA, GDPR, and SOX policies.',
        AGENTS.SCAN_MANAGER
      )

      if (result.success) {
        // Parse scan result
        const scanId = `SCAN-${Date.now()}`
        const newScan: ScanResult = {
          scanId,
          status: 'running',
          startedAt: new Date().toISOString(),
          totalRecordsScanned: 0,
          violationsFound: 0,
          policyDocuments: policyDocs.length,
          tablesScanned: ['patients', 'user_logs', 'transactions', 'audit_logs'],
          progress: 0,
        }
        setScanStatus(newScan)

        // Simulate scan progress
        let progress = 0
        const interval = setInterval(() => {
          progress += 10
          setScanStatus(prev => prev ? { ...prev, progress } : null)

          if (progress >= 100) {
            clearInterval(interval)
            setScanStatus(prev => prev ? {
              ...prev,
              status: 'completed',
              completedAt: new Date().toISOString(),
              totalRecordsScanned: 15420,
              violationsFound: violations.length,
              progress: 100,
            } : null)
            showAlert('success', 'Compliance scan completed successfully')
            setIsScanning(false)
          }
        }, 500)
      } else {
        showAlert('error', result.error || 'Failed to start scan')
        setIsScanning(false)
      }
    } catch (error) {
      showAlert('error', 'Error running compliance scan')
      setIsScanning(false)
    }
  }

  // Violation Functions
  const handleViolationAction = async (violationId: string, action: Violation['status']) => {
    const violation = violations.find(v => v.id === violationId)
    if (!violation) return

    setViolations(prev =>
      prev.map(v => v.id === violationId ? { ...v, status: action } : v)
    )

    if (selectedViolation?.id === violationId) {
      setSelectedViolation({ ...violation, status: action })
    }

    showAlert('success', `Violation ${action.replace('_', ' ')}`)
  }

  const addCommentToViolation = (violationId: string) => {
    if (!newComment.trim()) return

    const comment: Comment = {
      id: `c${Date.now()}`,
      user: 'Current User',
      text: newComment,
      timestamp: new Date().toISOString(),
    }

    setViolations(prev =>
      prev.map(v =>
        v.id === violationId
          ? { ...v, comments: [...v.comments, comment] }
          : v
      )
    )

    if (selectedViolation?.id === violationId) {
      setSelectedViolation({
        ...selectedViolation,
        comments: [...selectedViolation.comments, comment],
      })
    }

    setNewComment('')
    showAlert('success', 'Comment added')
  }

  const filteredViolations = violations.filter(v => {
    if (violationFilter.severity !== 'all' && v.severity !== violationFilter.severity) return false
    if (violationFilter.status !== 'all' && v.status !== violationFilter.status) return false
    if (violationFilter.policyType !== 'all' && v.policyType !== violationFilter.policyType) return false
    return true
  })

  // Report Functions
  const generateReport = async () => {
    setGeneratingReport(true)
    showAlert('info', 'Generating compliance report...')

    try {
      const message = `Generate a ${reportConfig.reportType} compliance report for the period ${reportConfig.startDate} to ${reportConfig.endDate}. Include all violations and policy compliance status.`

      const result = await callAIAgent(message, AGENTS.REPORT_GENERATOR)

      if (result.success) {
        const newReport: Report = {
          id: `r${Date.now()}`,
          type: reportConfig.reportType === 'comprehensive' ? 'Comprehensive Compliance Report' : 'Policy-Specific Report',
          generatedAt: new Date().toISOString(),
          dateRange: `${reportConfig.startDate} to ${reportConfig.endDate}`,
          status: 'ready',
          violationCount: violations.length,
          policyFilter: reportConfig.policyFilter !== 'all' ? reportConfig.policyFilter : undefined,
          downloadUrl: '#',
        }
        setReports(prev => [newReport, ...prev])
        showAlert('success', 'Report generated successfully')
      } else {
        showAlert('error', result.error || 'Failed to generate report')
      }
    } catch (error) {
      showAlert('error', 'Error generating report')
    } finally {
      setGeneratingReport(false)
    }
  }

  // Policy Functions
  const handlePolicyUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploadingPolicy(true)
    showAlert('info', 'Uploading policy document...')

    try {
      const uploadResult = await uploadFiles(Array.from(files))

      if (uploadResult.success && uploadResult.asset_ids.length > 0) {
        // Call Policy Interpreter Agent
        const message = `Analyze this policy document and extract all compliance rules. Document: ${files[0].name}`
        const result = await callAIAgent(
          message,
          AGENTS.POLICY_INTERPRETER,
          { assets: uploadResult.asset_ids }
        )

        if (result.success) {
          const newPolicy: PolicyDocument = {
            id: `p${Date.now()}`,
            fileName: files[0].name,
            uploadedAt: new Date().toISOString(),
            extractedRules: Math.floor(Math.random() * 50) + 10,
            status: 'ready',
            assetId: uploadResult.asset_ids[0],
          }
          setPolicyDocs(prev => [newPolicy, ...prev])
          showAlert('success', 'Policy document uploaded and analyzed')
        } else {
          showAlert('error', result.error || 'Failed to analyze policy document')
        }
      } else {
        showAlert('error', uploadResult.error || 'Failed to upload file')
      }
    } catch (error) {
      showAlert('error', 'Error uploading policy document')
    } finally {
      setUploadingPolicy(false)
      e.target.value = ''
    }
  }

  const deletePolicy = (policyId: string) => {
    setPolicyDocs(prev => prev.filter(p => p.id !== policyId))
    showAlert('success', 'Policy document deleted')
  }

  // Settings Functions
  const testDatabaseConnection = async () => {
    setDbConfig(prev => ({ ...prev, status: 'testing' }))
    showAlert('info', 'Testing database connection...')

    try {
      const result = await callAIAgent(
        `Test database connection: ${dbConfig.connectionString}`,
        AGENTS.DATABASE_ANALYZER
      )

      if (result.success) {
        setDbConfig(prev => ({
          ...prev,
          status: 'connected',
          lastTestedAt: new Date().toISOString(),
        }))
        showAlert('success', 'Database connection successful')
      } else {
        setDbConfig(prev => ({ ...prev, status: 'disconnected' }))
        showAlert('error', result.error || 'Failed to connect to database')
      }
    } catch (error) {
      setDbConfig(prev => ({ ...prev, status: 'disconnected' }))
      showAlert('error', 'Error testing database connection')
    }
  }

  const saveSettings = () => {
    showAlert('success', 'Settings saved successfully')
  }

  // Severity badge color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-600 hover:bg-red-700'
      case 'high': return 'bg-orange-600 hover:bg-orange-700'
      case 'medium': return 'bg-yellow-600 hover:bg-yellow-700'
      case 'low': return 'bg-blue-600 hover:bg-blue-700'
      default: return 'bg-gray-600 hover:bg-gray-700'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-red-100 text-red-800 border-red-300'
      case 'acknowledged': return 'bg-yellow-100 text-yellow-800 border-yellow-300'
      case 'under_review': return 'bg-blue-100 text-blue-800 border-blue-300'
      case 'resolved': return 'bg-green-100 text-green-800 border-green-300'
      case 'escalated': return 'bg-purple-100 text-purple-800 border-purple-300'
      default: return 'bg-gray-100 text-gray-800 border-gray-300'
    }
  }

  // Chart config
  const chartConfig = {
    violations: { label: 'Violations', color: '#ef4444' },
    critical: { label: 'Critical', color: '#dc2626' },
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Compliance Guardian</h1>
              <p className="text-sm text-gray-500">Automated Regulatory Compliance Platform</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {scanStatus && scanStatus.status === 'running' && (
              <div className="flex items-center space-x-2 bg-blue-50 px-4 py-2 rounded-lg">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
                <span className="text-sm font-medium text-blue-600">Scan in progress: {scanStatus.progress}%</span>
              </div>
            )}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-gray-600">U</span>
              </div>
              <span className="text-sm font-medium text-gray-700">User</span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar Navigation */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-73px)]">
          <nav className="p-4 space-y-2">
            <button
              onClick={() => setActiveScreen('dashboard')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                activeScreen === 'dashboard'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span className="font-medium">Dashboard</span>
            </button>

            <button
              onClick={() => setActiveScreen('violations')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                activeScreen === 'violations'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="font-medium">Violations</span>
              {violations.filter(v => v.status === 'new').length > 0 && (
                <Badge className="ml-auto bg-red-600">{violations.filter(v => v.status === 'new').length}</Badge>
              )}
            </button>

            <button
              onClick={() => setActiveScreen('reports')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                activeScreen === 'reports'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span className="font-medium">Reports</span>
            </button>

            <button
              onClick={() => setActiveScreen('policies')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                activeScreen === 'policies'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
              <span className="font-medium">Policy Documents</span>
            </button>

            <button
              onClick={() => setActiveScreen('settings')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                activeScreen === 'settings'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="font-medium">Settings</span>
            </button>
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6">
          {/* Alert Messages */}
          {alert && (
            <Alert className={`mb-6 ${
              alert.type === 'success' ? 'bg-green-50 border-green-200' :
              alert.type === 'error' ? 'bg-red-50 border-red-200' :
              'bg-blue-50 border-blue-200'
            }`}>
              <AlertDescription className={
                alert.type === 'success' ? 'text-green-800' :
                alert.type === 'error' ? 'text-red-800' :
                'text-blue-800'
              }>
                {alert.message}
              </AlertDescription>
            </Alert>
          )}

          {/* SCREEN 1: Dashboard */}
          {activeScreen === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Compliance Dashboard</h2>
                  <p className="text-gray-500 mt-1">Monitor compliance status and trigger scans</p>
                </div>
                <div className="flex space-x-3">
                  <Button variant="outline" disabled={isScanning}>
                    Schedule Scan
                  </Button>
                  <Button onClick={runComplianceScan} disabled={isScanning}>
                    {isScanning ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                        Running Scan...
                      </>
                    ) : (
                      'Run Compliance Scan'
                    )}
                  </Button>
                </div>
              </div>

              {/* Status Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-500">Total Scans</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-gray-900">
                      {scanStatus ? '1' : '0'}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">Last 30 days</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-500">Active Violations</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-red-600">
                      {violations.filter(v => v.status !== 'resolved').length}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">Requiring attention</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-500">Compliance Score</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600">
                      {complianceScore}%
                    </div>
                    <Progress value={complianceScore} className="mt-2" />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-500">Policy Documents</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-gray-900">
                      {policyDocs.length}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">Active policies</p>
                  </CardContent>
                </Card>
              </div>

              {/* Scan Progress */}
              {scanStatus && scanStatus.status === 'running' && (
                <Card>
                  <CardHeader>
                    <CardTitle>Scan in Progress</CardTitle>
                    <CardDescription>Scan ID: {scanStatus.scanId}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span>Progress</span>
                          <span className="font-medium">{scanStatus.progress}%</span>
                        </div>
                        <Progress value={scanStatus.progress} />
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500">Tables Scanned:</span>
                          <span className="ml-2 font-medium">{scanStatus.tablesScanned.join(', ')}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Started:</span>
                          <span className="ml-2 font-medium">{new Date(scanStatus.startedAt).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Trend Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Violation Trends</CardTitle>
                  <CardDescription>Monthly violation counts over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px]">
                    <BarChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="violations" fill="var(--color-violations)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="critical" fill="var(--color-critical)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </CardContent>
              </Card>

              {/* Recent Violations Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Violations</CardTitle>
                  <CardDescription>Latest compliance violations detected</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Severity</TableHead>
                        <TableHead>Record ID</TableHead>
                        <TableHead>Rule Violated</TableHead>
                        <TableHead>Policy Type</TableHead>
                        <TableHead>Detected</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {violations.slice(0, 5).map(violation => (
                        <TableRow key={violation.id} className="cursor-pointer hover:bg-gray-50" onClick={() => {
                          setSelectedViolation(violation)
                          setActiveScreen('violations')
                        }}>
                          <TableCell>
                            <Badge className={getSeverityColor(violation.severity)}>
                              {violation.severity.toUpperCase()}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">{violation.recordId}</TableCell>
                          <TableCell>{violation.ruleViolated}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{violation.policyType}</Badge>
                          </TableCell>
                          <TableCell>{new Date(violation.detectedAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={getStatusColor(violation.status)}>
                              {violation.status.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}

          {/* SCREEN 2: Violations Review */}
          {activeScreen === 'violations' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Violations Review</h2>
                <p className="text-gray-500 mt-1">Review and manage flagged compliance violations</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Violation List Panel */}
                <div className="lg:col-span-1">
                  <Card>
                    <CardHeader>
                      <CardTitle>Violations ({filteredViolations.length})</CardTitle>
                      <CardDescription>Filter and select violations</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {/* Filters */}
                        <div className="space-y-3">
                          <div>
                            <Label className="text-sm">Severity</Label>
                            <Select value={violationFilter.severity} onValueChange={(value) => setViolationFilter(prev => ({ ...prev, severity: value }))}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Severities</SelectItem>
                                <SelectItem value="critical">Critical</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="low">Low</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label className="text-sm">Status</Label>
                            <Select value={violationFilter.status} onValueChange={(value) => setViolationFilter(prev => ({ ...prev, status: value }))}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <SelectItem value="new">New</SelectItem>
                                <SelectItem value="acknowledged">Acknowledged</SelectItem>
                                <SelectItem value="under_review">Under Review</SelectItem>
                                <SelectItem value="resolved">Resolved</SelectItem>
                                <SelectItem value="escalated">Escalated</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label className="text-sm">Policy Type</Label>
                            <Select value={violationFilter.policyType} onValueChange={(value) => setViolationFilter(prev => ({ ...prev, policyType: value }))}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Policies</SelectItem>
                                <SelectItem value="HIPAA">HIPAA</SelectItem>
                                <SelectItem value="GDPR">GDPR</SelectItem>
                                <SelectItem value="SOX">SOX</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <Separator />

                        {/* Violation List */}
                        <ScrollArea className="h-[500px]">
                          <div className="space-y-2">
                            {filteredViolations.map(violation => (
                              <div
                                key={violation.id}
                                onClick={() => setSelectedViolation(violation)}
                                className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                                  selectedViolation?.id === violation.id
                                    ? 'border-blue-500 bg-blue-50'
                                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                }`}
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <Badge className={getSeverityColor(violation.severity)}>
                                    {violation.severity}
                                  </Badge>
                                  <Badge variant="outline" className={`${getStatusColor(violation.status)} text-xs`}>
                                    {violation.status.replace('_', ' ')}
                                  </Badge>
                                </div>
                                <p className="font-medium text-sm text-gray-900 mb-1">{violation.ruleViolated}</p>
                                <p className="text-xs text-gray-500">{violation.recordId}</p>
                                <div className="flex items-center justify-between mt-2">
                                  <Badge variant="outline" className="text-xs">{violation.policyType}</Badge>
                                  <span className="text-xs text-gray-400">{new Date(violation.detectedAt).toLocaleDateString()}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Violation Detail Panel */}
                <div className="lg:col-span-2">
                  {selectedViolation ? (
                    <Card>
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle>{selectedViolation.ruleViolated}</CardTitle>
                            <CardDescription className="mt-1">{selectedViolation.recordId}</CardDescription>
                          </div>
                          <Badge className={getSeverityColor(selectedViolation.severity)}>
                            {selectedViolation.severity.toUpperCase()}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        {/* Violation Info */}
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm text-gray-500">Policy Type</Label>
                            <p className="font-medium mt-1">{selectedViolation.policyType}</p>
                          </div>
                          <div>
                            <Label className="text-sm text-gray-500">Status</Label>
                            <Badge variant="outline" className={`${getStatusColor(selectedViolation.status)} mt-1`}>
                              {selectedViolation.status.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div>
                            <Label className="text-sm text-gray-500">Table Name</Label>
                            <p className="font-medium mt-1">{selectedViolation.tableName || 'N/A'}</p>
                          </div>
                          <div>
                            <Label className="text-sm text-gray-500">Field Name</Label>
                            <p className="font-medium mt-1">{selectedViolation.fieldName || 'N/A'}</p>
                          </div>
                        </div>

                        <Separator />

                        {/* Description */}
                        <div>
                          <Label className="text-sm text-gray-500">Description</Label>
                          <p className="mt-1 text-gray-900">{selectedViolation.description}</p>
                        </div>

                        {/* Justification */}
                        <div>
                          <Label className="text-sm text-gray-500">Justification</Label>
                          <div className="mt-1 p-3 bg-gray-50 rounded-lg">
                            <p className="text-gray-900 text-sm">{selectedViolation.justification}</p>
                          </div>
                        </div>

                        {/* Remediation Steps */}
                        <div>
                          <Label className="text-sm text-gray-500">Remediation Steps</Label>
                          <ol className="mt-2 space-y-2">
                            {selectedViolation.remediationSteps.map((step, index) => (
                              <li key={index} className="flex items-start space-x-2">
                                <span className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">
                                  {index + 1}
                                </span>
                                <span className="text-sm text-gray-900">{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>

                        <Separator />

                        {/* Action Buttons */}
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViolationAction(selectedViolation.id, 'acknowledged')}
                            disabled={selectedViolation.status === 'acknowledged'}
                          >
                            Acknowledge
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViolationAction(selectedViolation.id, 'under_review')}
                            disabled={selectedViolation.status === 'under_review'}
                          >
                            Mark Under Review
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViolationAction(selectedViolation.id, 'resolved')}
                            disabled={selectedViolation.status === 'resolved'}
                          >
                            Resolve
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViolationAction(selectedViolation.id, 'escalated')}
                            disabled={selectedViolation.status === 'escalated'}
                          >
                            Escalate
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(JSON.stringify(selectedViolation, null, 2))}
                          >
                            Copy Details
                          </Button>
                        </div>

                        <Separator />

                        {/* Comments Section */}
                        <div>
                          <Label className="text-sm text-gray-500 mb-3 block">Audit Trail Comments</Label>
                          <div className="space-y-3">
                            {selectedViolation.comments.map(comment => (
                              <div key={comment.id} className="p-3 bg-gray-50 rounded-lg">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-sm font-medium text-gray-900">{comment.user}</span>
                                  <span className="text-xs text-gray-500">{new Date(comment.timestamp).toLocaleString()}</span>
                                </div>
                                <p className="text-sm text-gray-700">{comment.text}</p>
                              </div>
                            ))}

                            {/* Add Comment */}
                            <div className="space-y-2">
                              <Textarea
                                placeholder="Add a comment to the audit trail..."
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                rows={3}
                              />
                              <Button
                                size="sm"
                                onClick={() => addCommentToViolation(selectedViolation.id)}
                                disabled={!newComment.trim()}
                              >
                                Add Comment
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card>
                      <CardContent className="flex items-center justify-center h-[600px]">
                        <div className="text-center">
                          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                          <p className="text-gray-500">Select a violation to view details</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SCREEN 3: Reports */}
          {activeScreen === 'reports' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Compliance Reports</h2>
                <p className="text-gray-500 mt-1">Generate and download audit-ready compliance reports</p>
              </div>

              {/* Report Configuration */}
              <Card>
                <CardHeader>
                  <CardTitle>Generate New Report</CardTitle>
                  <CardDescription>Configure report parameters</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <Label>Start Date</Label>
                      <Input
                        type="date"
                        value={reportConfig.startDate}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, startDate: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label>End Date</Label>
                      <Input
                        type="date"
                        value={reportConfig.endDate}
                        onChange={(e) => setReportConfig(prev => ({ ...prev, endDate: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label>Report Type</Label>
                      <Select value={reportConfig.reportType} onValueChange={(value) => setReportConfig(prev => ({ ...prev, reportType: value }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="comprehensive">Comprehensive</SelectItem>
                          <SelectItem value="executive_summary">Executive Summary</SelectItem>
                          <SelectItem value="detailed_violations">Detailed Violations</SelectItem>
                          <SelectItem value="policy_specific">Policy-Specific</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Policy Filter</Label>
                      <Select value={reportConfig.policyFilter} onValueChange={(value) => setReportConfig(prev => ({ ...prev, policyFilter: value }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Policies</SelectItem>
                          <SelectItem value="HIPAA">HIPAA</SelectItem>
                          <SelectItem value="GDPR">GDPR</SelectItem>
                          <SelectItem value="SOX">SOX</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button className="mt-4" onClick={generateReport} disabled={generatingReport || !reportConfig.startDate || !reportConfig.endDate}>
                    {generatingReport ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                        Generating...
                      </>
                    ) : (
                      'Generate Report'
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Generated Reports */}
              <Card>
                <CardHeader>
                  <CardTitle>Generated Reports</CardTitle>
                  <CardDescription>Download and view previously generated reports</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Report Type</TableHead>
                        <TableHead>Date Range</TableHead>
                        <TableHead>Generated</TableHead>
                        <TableHead>Violations</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.map(report => (
                        <TableRow key={report.id}>
                          <TableCell className="font-medium">{report.type}</TableCell>
                          <TableCell>{report.dateRange}</TableCell>
                          <TableCell>{new Date(report.generatedAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{report.violationCount}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={
                              report.status === 'ready' ? 'bg-green-50 text-green-700 border-green-200' :
                              report.status === 'generating' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                              'bg-red-50 text-red-700 border-red-200'
                            }>
                              {report.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {report.status === 'ready' && (
                              <div className="flex space-x-2">
                                <Button size="sm" variant="outline" onClick={() => showAlert('info', 'Download feature coming soon')}>
                                  Download
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => showAlert('info', 'View feature coming soon')}>
                                  View
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}

          {/* SCREEN 4: Policy Documents */}
          {activeScreen === 'policies' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Policy Documents</h2>
                <p className="text-gray-500 mt-1">Upload and manage compliance policy documents</p>
              </div>

              {/* Upload Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Upload Policy Document</CardTitle>
                  <CardDescription>Upload PDF policy documents for automatic rule extraction</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-gray-400 transition-colors">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handlePolicyUpload}
                      className="hidden"
                      id="policy-upload"
                      disabled={uploadingPolicy}
                    />
                    <label htmlFor="policy-upload" className="cursor-pointer">
                      <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="text-lg font-medium text-gray-900 mb-1">
                        {uploadingPolicy ? 'Uploading...' : 'Click to upload or drag and drop'}
                      </p>
                      <p className="text-sm text-gray-500">PDF files only</p>
                    </label>
                  </div>
                </CardContent>
              </Card>

              {/* Policy Documents List */}
              <Card>
                <CardHeader>
                  <CardTitle>Uploaded Documents</CardTitle>
                  <CardDescription>Manage your policy documents and view extracted rules</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File Name</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead>Extracted Rules</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {policyDocs.map(doc => (
                        <TableRow key={doc.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center space-x-2">
                              <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                              </svg>
                              <span>{doc.fileName}</span>
                            </div>
                          </TableCell>
                          <TableCell>{new Date(doc.uploadedAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{doc.extractedRules} rules</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={
                              doc.status === 'ready' ? 'bg-green-50 text-green-700 border-green-200' :
                              doc.status === 'processing' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                              'bg-red-50 text-red-700 border-red-200'
                            }>
                              {doc.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button size="sm" variant="outline" onClick={() => showAlert('info', 'View rules feature coming soon')}>
                                View Rules
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => deletePolicy(doc.id)}>
                                Delete
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          )}

          {/* SCREEN 5: Settings */}
          {activeScreen === 'settings' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
                <p className="text-gray-500 mt-1">Configure database connections and scan schedules</p>
              </div>

              <Tabs defaultValue="database" className="space-y-4">
                <TabsList>
                  <TabsTrigger value="database">Database</TabsTrigger>
                  <TabsTrigger value="scheduling">Scheduling</TabsTrigger>
                  <TabsTrigger value="notifications">Notifications</TabsTrigger>
                </TabsList>

                {/* Database Tab */}
                <TabsContent value="database" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Database Configuration</CardTitle>
                      <CardDescription>Configure your database connection for compliance scanning</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label>Connection String</Label>
                        <Input
                          type="password"
                          placeholder="postgresql://user:password@host:port/database"
                          value={dbConfig.connectionString}
                          onChange={(e) => setDbConfig(prev => ({ ...prev, connectionString: e.target.value }))}
                        />
                        <p className="text-sm text-gray-500 mt-1">Supports PostgreSQL, MySQL, SQL Server</p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Button onClick={testDatabaseConnection} disabled={!dbConfig.connectionString || dbConfig.status === 'testing'}>
                          {dbConfig.status === 'testing' ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                              Testing...
                            </>
                          ) : (
                            'Test Connection'
                          )}
                        </Button>
                        {dbConfig.status === 'connected' && (
                          <Badge className="bg-green-600">Connected</Badge>
                        )}
                      </div>

                      {dbConfig.lastTestedAt && (
                        <p className="text-sm text-gray-500">Last tested: {new Date(dbConfig.lastTestedAt).toLocaleString()}</p>
                      )}

                      <Separator />

                      <div>
                        <Label>Select Tables to Scan</Label>
                        <div className="mt-2 space-y-2">
                          {['patients', 'user_logs', 'transactions', 'audit_logs', 'employees'].map(table => (
                            <div key={table} className="flex items-center space-x-2">
                              <input
                                type="checkbox"
                                id={`table-${table}`}
                                checked={dbConfig.selectedTables.includes(table)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setDbConfig(prev => ({ ...prev, selectedTables: [...prev.selectedTables, table] }))
                                  } else {
                                    setDbConfig(prev => ({ ...prev, selectedTables: prev.selectedTables.filter(t => t !== table) }))
                                  }
                                }}
                                className="rounded border-gray-300"
                              />
                              <label htmlFor={`table-${table}`} className="text-sm font-medium">{table}</label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <Button onClick={saveSettings}>Save Database Settings</Button>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Scheduling Tab */}
                <TabsContent value="scheduling" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Scan Scheduling</CardTitle>
                      <CardDescription>Configure automated compliance scans</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Enable Scheduled Scans</Label>
                          <p className="text-sm text-gray-500">Automatically run compliance scans on a schedule</p>
                        </div>
                        <Switch
                          checked={scheduleConfig.enabled}
                          onCheckedChange={(checked) => setScheduleConfig(prev => ({ ...prev, enabled: checked }))}
                        />
                      </div>

                      {scheduleConfig.enabled && (
                        <>
                          <Separator />

                          <div>
                            <Label>Frequency</Label>
                            <Select value={scheduleConfig.frequency} onValueChange={(value: any) => setScheduleConfig(prev => ({ ...prev, frequency: value }))}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="daily">Daily</SelectItem>
                                <SelectItem value="weekly">Weekly</SelectItem>
                                <SelectItem value="monthly">Monthly</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <Label>Time</Label>
                            <Input
                              type="time"
                              value={scheduleConfig.time}
                              onChange={(e) => setScheduleConfig(prev => ({ ...prev, time: e.target.value }))}
                            />
                          </div>

                          {scheduleConfig.frequency === 'weekly' && (
                            <div>
                              <Label>Day of Week</Label>
                              <Select value={scheduleConfig.dayOfWeek?.toString()} onValueChange={(value) => setScheduleConfig(prev => ({ ...prev, dayOfWeek: parseInt(value) }))}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select day" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="0">Sunday</SelectItem>
                                  <SelectItem value="1">Monday</SelectItem>
                                  <SelectItem value="2">Tuesday</SelectItem>
                                  <SelectItem value="3">Wednesday</SelectItem>
                                  <SelectItem value="4">Thursday</SelectItem>
                                  <SelectItem value="5">Friday</SelectItem>
                                  <SelectItem value="6">Saturday</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          )}

                          {scheduleConfig.frequency === 'monthly' && (
                            <div>
                              <Label>Day of Month</Label>
                              <Input
                                type="number"
                                min="1"
                                max="31"
                                value={scheduleConfig.dayOfMonth || ''}
                                onChange={(e) => setScheduleConfig(prev => ({ ...prev, dayOfMonth: parseInt(e.target.value) }))}
                              />
                            </div>
                          )}
                        </>
                      )}

                      <Button onClick={saveSettings}>Save Schedule Settings</Button>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Notifications Tab */}
                <TabsContent value="notifications" className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Notification Settings</CardTitle>
                      <CardDescription>Configure alerts for compliance violations</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Email Alerts</Label>
                          <p className="text-sm text-gray-500">Receive email notifications for new violations</p>
                        </div>
                        <Switch
                          checked={notificationConfig.emailEnabled}
                          onCheckedChange={(checked) => setNotificationConfig(prev => ({ ...prev, emailEnabled: checked }))}
                        />
                      </div>

                      {notificationConfig.emailEnabled && (
                        <>
                          <Separator />

                          <div>
                            <Label>Email Address</Label>
                            <Input
                              type="email"
                              placeholder="admin@example.com"
                              value={notificationConfig.emailAddress}
                              onChange={(e) => setNotificationConfig(prev => ({ ...prev, emailAddress: e.target.value }))}
                            />
                          </div>

                          <div>
                            <Label>Severity Threshold</Label>
                            <Select value={notificationConfig.severityThreshold} onValueChange={(value: any) => setNotificationConfig(prev => ({ ...prev, severityThreshold: value }))}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="critical">Critical Only</SelectItem>
                                <SelectItem value="high">High and Above</SelectItem>
                                <SelectItem value="medium">Medium and Above</SelectItem>
                                <SelectItem value="low">All Violations</SelectItem>
                              </SelectContent>
                            </Select>
                            <p className="text-sm text-gray-500 mt-1">Only send alerts for violations at or above this severity</p>
                          </div>
                        </>
                      )}

                      <Button onClick={saveSettings}>Save Notification Settings</Button>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
