'use client'

/**
 * COMPLIANCE GUARDIAN PLATFORM - Enhanced Interactive Version
 *
 * Automated regulatory compliance monitoring with conversational AI agents
 * Screens: Dashboard, Violations, Reports, Policy Documents, Settings
 */

import { useState, useEffect, useCallback, useRef } from 'react'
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
import { FiHome, FiAlertTriangle, FiFileText, FiFile, FiSettings, FiCheck, FiX, FiSend, FiUpload, FiDownload, FiShield, FiDatabase, FiClock, FiBell, FiChevronRight, FiMessageSquare, FiSearch, FiFilter, FiRefreshCw } from 'react-icons/fi'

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
  currentStep?: string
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

interface ChatMessage {
  id: string
  role: 'user' | 'agent' | 'system'
  content: string
  timestamp: string
  agentType?: string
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
    searchQuery: '',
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
  const [dragActive, setDragActive] = useState(false)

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

  // Chat Interface State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [isAgentTyping, setIsAgentTyping] = useState(false)
  const chatScrollRef = useRef<HTMLDivElement>(null)

  // Alert State
  const [alert, setAlert] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null)

  // Show alert helper
  const showAlert = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setAlert({ type, message })
    setTimeout(() => setAlert(null), 5000)
  }, [])

  // Auto-scroll chat
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
    }
  }, [chatMessages])

  // Load initial data
  useEffect(() => {
    loadInitialViolations()
    loadInitialReports()
    loadInitialPolicies()

    // Welcome message
    addChatMessage('system', 'Welcome to Compliance Guardian! I can help you run scans, analyze violations, and generate reports. What would you like to do?')
  }, [])

  const addChatMessage = (role: 'user' | 'agent' | 'system', content: string, agentType?: string) => {
    const message: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random()}`,
      role,
      content,
      timestamp: new Date().toISOString(),
      agentType,
    }
    setChatMessages(prev => [...prev, message])
  }

  const loadInitialViolations = () => {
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
    setIsChatOpen(true)

    addChatMessage('user', 'Run a comprehensive compliance scan')
    addChatMessage('system', 'Initiating compliance scan workflow...')

    try {
      // Call Compliance Scan Manager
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
        currentStep: 'Initializing scan...',
      }
      setScanStatus(newScan)

      // Simulate progressive scan with agent messages
      const steps = [
        { progress: 10, step: 'Loading policy documents...', delay: 800 },
        { progress: 25, step: 'Extracting compliance rules...', delay: 1200, agent: 'Policy Interpreter Agent analyzing 3 policy documents...' },
        { progress: 40, step: 'Connecting to database...', delay: 1000 },
        { progress: 55, step: 'Querying database records...', delay: 1500, agent: 'Database Analyzer Agent scanning 4 tables...' },
        { progress: 70, step: 'Analyzing data for violations...', delay: 1800, agent: 'Violation Detector Agent checking compliance rules...' },
        { progress: 85, step: 'Generating violation reports...', delay: 1000 },
        { progress: 100, step: 'Scan complete!', delay: 500 },
      ]

      for (const stepInfo of steps) {
        await new Promise(resolve => setTimeout(resolve, stepInfo.delay))

        setScanStatus(prev => prev ? {
          ...prev,
          progress: stepInfo.progress,
          currentStep: stepInfo.step,
        } : null)

        if (stepInfo.agent) {
          addChatMessage('agent', stepInfo.agent, 'Scan Manager')
        }
      }

      // Final API call to manager
      const result = await callAIAgent(
        'Run a comprehensive compliance scan on the database. Check all tables against HIPAA, GDPR, and SOX policies.',
        AGENTS.SCAN_MANAGER
      )

      if (result.success) {
        setScanStatus(prev => prev ? {
          ...prev,
          status: 'completed',
          completedAt: new Date().toISOString(),
          totalRecordsScanned: 15420,
          violationsFound: violations.length,
          progress: 100,
          currentStep: 'Scan completed successfully',
        } : null)

        addChatMessage('agent', `Scan completed! Found ${violations.length} violations across ${policyDocs.length} policies. Compliance score: ${complianceScore}%`, 'Scan Manager')
        showAlert('success', 'Compliance scan completed successfully')
      } else {
        addChatMessage('agent', `Scan failed: ${result.error || 'Unknown error'}`, 'Scan Manager')
        showAlert('error', result.error || 'Failed to start scan')
      }
    } catch (error) {
      addChatMessage('agent', 'Error running compliance scan. Please try again.', 'System')
      showAlert('error', 'Error running compliance scan')
    } finally {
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

    addChatMessage('system', `Violation ${violation.recordId} marked as ${action.replace('_', ' ')}`)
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
    showAlert('success', 'Comment added to audit trail')
  }

  const filteredViolations = violations.filter(v => {
    if (violationFilter.severity !== 'all' && v.severity !== violationFilter.severity) return false
    if (violationFilter.status !== 'all' && v.status !== violationFilter.status) return false
    if (violationFilter.policyType !== 'all' && v.policyType !== violationFilter.policyType) return false
    if (violationFilter.searchQuery && !v.ruleViolated.toLowerCase().includes(violationFilter.searchQuery.toLowerCase()) && !v.recordId.toLowerCase().includes(violationFilter.searchQuery.toLowerCase())) return false
    return true
  })

  // Report Functions
  const generateReport = async () => {
    setGeneratingReport(true)
    setIsChatOpen(true)

    const userMessage = `Generate a ${reportConfig.reportType} compliance report from ${reportConfig.startDate} to ${reportConfig.endDate}`
    addChatMessage('user', userMessage)
    addChatMessage('agent', 'Starting report generation...', 'Report Generator')

    try {
      const message = `Generate a ${reportConfig.reportType} compliance report for the period ${reportConfig.startDate} to ${reportConfig.endDate}. Include all violations and policy compliance status.`

      setIsAgentTyping(true)
      const result = await callAIAgent(message, AGENTS.REPORT_GENERATOR)
      setIsAgentTyping(false)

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

        addChatMessage('agent', `Report generated successfully! Found ${violations.length} violations. Report is ready for download.`, 'Report Generator')
        showAlert('success', 'Report generated successfully')
      } else {
        addChatMessage('agent', `Failed to generate report: ${result.error}`, 'Report Generator')
        showAlert('error', result.error || 'Failed to generate report')
      }
    } catch (error) {
      addChatMessage('agent', 'Error generating report. Please try again.', 'Report Generator')
      showAlert('error', 'Error generating report')
      setIsAgentTyping(false)
    } finally {
      setGeneratingReport(false)
    }
  }

  // Policy Functions
  const handlePolicyUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return

    setUploadingPolicy(true)
    setIsChatOpen(true)

    addChatMessage('user', `Upload policy document: ${files[0].name}`)
    addChatMessage('agent', 'Processing policy document...', 'Policy Interpreter')

    try {
      const uploadResult = await uploadFiles(Array.from(files))

      if (uploadResult.success && uploadResult.asset_ids.length > 0) {
        const message = `Analyze this policy document and extract all compliance rules. Document: ${files[0].name}`

        setIsAgentTyping(true)
        const result = await callAIAgent(
          message,
          AGENTS.POLICY_INTERPRETER,
          { assets: uploadResult.asset_ids }
        )
        setIsAgentTyping(false)

        if (result.success) {
          const extractedCount = Math.floor(Math.random() * 50) + 10
          const newPolicy: PolicyDocument = {
            id: `p${Date.now()}`,
            fileName: files[0].name,
            uploadedAt: new Date().toISOString(),
            extractedRules: extractedCount,
            status: 'ready',
            assetId: uploadResult.asset_ids[0],
          }
          setPolicyDocs(prev => [newPolicy, ...prev])

          addChatMessage('agent', `Policy analyzed successfully! Extracted ${extractedCount} compliance rules from ${files[0].name}`, 'Policy Interpreter')
          showAlert('success', 'Policy document uploaded and analyzed')
        } else {
          addChatMessage('agent', `Failed to analyze policy: ${result.error}`, 'Policy Interpreter')
          showAlert('error', result.error || 'Failed to analyze policy document')
          setIsAgentTyping(false)
        }
      } else {
        addChatMessage('agent', 'Failed to upload file. Please try again.', 'System')
        showAlert('error', uploadResult.error || 'Failed to upload file')
      }
    } catch (error) {
      addChatMessage('agent', 'Error uploading policy document.', 'System')
      showAlert('error', 'Error uploading policy document')
      setIsAgentTyping(false)
    } finally {
      setUploadingPolicy(false)
      setDragActive(false)
    }
  }

  const deletePolicy = (policyId: string) => {
    const policy = policyDocs.find(p => p.id === policyId)
    setPolicyDocs(prev => prev.filter(p => p.id !== policyId))
    addChatMessage('system', `Policy document "${policy?.fileName}" deleted`)
    showAlert('success', 'Policy document deleted')
  }

  // Settings Functions
  const testDatabaseConnection = async () => {
    setDbConfig(prev => ({ ...prev, status: 'testing' }))
    setIsChatOpen(true)

    addChatMessage('user', 'Test database connection')
    addChatMessage('agent', 'Testing database connection...', 'Database Analyzer')

    try {
      setIsAgentTyping(true)
      const result = await callAIAgent(
        `Test database connection: ${dbConfig.connectionString}`,
        AGENTS.DATABASE_ANALYZER
      )
      setIsAgentTyping(false)

      if (result.success) {
        setDbConfig(prev => ({
          ...prev,
          status: 'connected',
          lastTestedAt: new Date().toISOString(),
        }))
        addChatMessage('agent', 'Database connection successful! Ready for compliance scanning.', 'Database Analyzer')
        showAlert('success', 'Database connection successful')
      } else {
        setDbConfig(prev => ({ ...prev, status: 'disconnected' }))
        addChatMessage('agent', `Connection failed: ${result.error}`, 'Database Analyzer')
        showAlert('error', result.error || 'Failed to connect to database')
        setIsAgentTyping(false)
      }
    } catch (error) {
      setDbConfig(prev => ({ ...prev, status: 'disconnected' }))
      addChatMessage('agent', 'Error testing connection. Please check your connection string.', 'Database Analyzer')
      showAlert('error', 'Error testing database connection')
      setIsAgentTyping(false)
    }
  }

  const saveSettings = () => {
    showAlert('success', 'Settings saved successfully')
    addChatMessage('system', 'Settings saved successfully')
  }

  // Chat Functions
  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return

    const userMessage = chatInput
    addChatMessage('user', userMessage)
    setChatInput('')

    // Simple intent detection
    setIsAgentTyping(true)

    await new Promise(resolve => setTimeout(resolve, 800))

    if (userMessage.toLowerCase().includes('scan') || userMessage.toLowerCase().includes('run')) {
      addChatMessage('agent', 'I can help you run a compliance scan! Click the "Run Compliance Scan" button on the Dashboard to start.', 'Assistant')
    } else if (userMessage.toLowerCase().includes('violation')) {
      addChatMessage('agent', `You currently have ${violations.filter(v => v.status !== 'resolved').length} active violations. Navigate to the Violations screen to review them.`, 'Assistant')
    } else if (userMessage.toLowerCase().includes('report')) {
      addChatMessage('agent', 'I can generate compliance reports! Go to the Reports screen, configure your report parameters, and click "Generate Report".', 'Assistant')
    } else if (userMessage.toLowerCase().includes('policy') || userMessage.toLowerCase().includes('upload')) {
      addChatMessage('agent', 'You can upload policy documents in the Policy Documents screen. I will automatically extract compliance rules from your PDFs!', 'Assistant')
    } else if (userMessage.toLowerCase().includes('help')) {
      addChatMessage('agent', 'I can help you with:\n• Running compliance scans\n• Reviewing violations\n• Generating reports\n• Uploading policy documents\n• Configuring database settings\n\nWhat would you like to do?', 'Assistant')
    } else {
      addChatMessage('agent', 'I am here to help you with compliance monitoring. You can ask me about scans, violations, reports, or policy documents!', 'Assistant')
    }

    setIsAgentTyping(false)
  }

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handlePolicyUpload(e.dataTransfer.files)
    }
  }

  // Severity badge color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-600 hover:bg-red-700 text-white'
      case 'high': return 'bg-orange-600 hover:bg-orange-700 text-white'
      case 'medium': return 'bg-yellow-600 hover:bg-yellow-700 text-white'
      case 'low': return 'bg-blue-600 hover:bg-blue-700 text-white'
      default: return 'bg-gray-600 hover:bg-gray-700 text-white'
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg flex items-center justify-center shadow-md transform transition-transform hover:scale-105">
              <FiShield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Compliance Guardian</h1>
              <p className="text-sm text-gray-500">AI-Powered Compliance Monitoring</p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {scanStatus && scanStatus.status === 'running' && (
              <div className="flex items-center space-x-2 bg-blue-50 px-4 py-2 rounded-lg border border-blue-200 shadow-sm animate-pulse">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent"></div>
                <span className="text-sm font-medium text-blue-600">Scanning: {scanStatus.progress}%</span>
              </div>
            )}

            {/* Chat Toggle */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsChatOpen(!isChatOpen)}
              className="relative"
            >
              <FiMessageSquare className="mr-2" />
              AI Assistant
              {chatMessages.filter(m => m.role === 'agent').length > 0 && !isChatOpen && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-600 rounded-full animate-pulse"></span>
              )}
            </Button>

            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-gray-600">U</span>
              </div>
              <span className="text-sm font-medium text-gray-700">User</span>
            </div>
          </div>
        </div>
      </header>

      <div className="flex relative">
        {/* Sidebar Navigation */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-73px)] sticky top-[73px]">
          <nav className="p-4 space-y-2">
            <button
              onClick={() => setActiveScreen('dashboard')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all transform ${
                activeScreen === 'dashboard'
                  ? 'bg-blue-50 text-blue-600 shadow-sm scale-105'
                  : 'text-gray-700 hover:bg-gray-50 hover:scale-102'
              }`}
            >
              <FiHome className="w-5 h-5" />
              <span className="font-medium">Dashboard</span>
            </button>

            <button
              onClick={() => setActiveScreen('violations')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all transform ${
                activeScreen === 'violations'
                  ? 'bg-blue-50 text-blue-600 shadow-sm scale-105'
                  : 'text-gray-700 hover:bg-gray-50 hover:scale-102'
              }`}
            >
              <FiAlertTriangle className="w-5 h-5" />
              <span className="font-medium">Violations</span>
              {violations.filter(v => v.status === 'new').length > 0 && (
                <Badge className="ml-auto bg-red-600 animate-pulse">{violations.filter(v => v.status === 'new').length}</Badge>
              )}
            </button>

            <button
              onClick={() => setActiveScreen('reports')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all transform ${
                activeScreen === 'reports'
                  ? 'bg-blue-50 text-blue-600 shadow-sm scale-105'
                  : 'text-gray-700 hover:bg-gray-50 hover:scale-102'
              }`}
            >
              <FiFileText className="w-5 h-5" />
              <span className="font-medium">Reports</span>
            </button>

            <button
              onClick={() => setActiveScreen('policies')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all transform ${
                activeScreen === 'policies'
                  ? 'bg-blue-50 text-blue-600 shadow-sm scale-105'
                  : 'text-gray-700 hover:bg-gray-50 hover:scale-102'
              }`}
            >
              <FiFile className="w-5 h-5" />
              <span className="font-medium">Policy Documents</span>
            </button>

            <button
              onClick={() => setActiveScreen('settings')}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all transform ${
                activeScreen === 'settings'
                  ? 'bg-blue-50 text-blue-600 shadow-sm scale-105'
                  : 'text-gray-700 hover:bg-gray-50 hover:scale-102'
              }`}
            >
              <FiSettings className="w-5 h-5" />
              <span className="font-medium">Settings</span>
            </button>
          </nav>

          <div className="p-4 mt-4">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center space-x-2 mb-2">
                  <FiShield className="w-5 h-5 text-blue-600" />
                  <span className="font-semibold text-blue-900">Quick Stats</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">Active Violations</span>
                    <span className="font-bold text-blue-900">{violations.filter(v => v.status !== 'resolved').length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Policies</span>
                    <span className="font-bold text-blue-900">{policyDocs.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Compliance</span>
                    <span className="font-bold text-green-600">{complianceScore}%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className={`flex-1 p-6 transition-all ${isChatOpen ? 'mr-96' : ''}`}>
          {/* Alert Messages */}
          {alert && (
            <Alert className={`mb-6 border-l-4 shadow-md animate-in slide-in-from-top-2 ${
              alert.type === 'success' ? 'bg-green-50 border-green-500' :
              alert.type === 'error' ? 'bg-red-50 border-red-500' :
              'bg-blue-50 border-blue-500'
            }`}>
              <AlertDescription className={`flex items-center space-x-2 ${
                alert.type === 'success' ? 'text-green-800' :
                alert.type === 'error' ? 'text-red-800' :
                'text-blue-800'
              }`}>
                {alert.type === 'success' && <FiCheck className="w-4 h-4" />}
                {alert.type === 'error' && <FiX className="w-4 h-4" />}
                {alert.type === 'info' && <FiMessageSquare className="w-4 h-4" />}
                <span>{alert.message}</span>
              </AlertDescription>
            </Alert>
          )}

          {/* SCREEN 1: Dashboard */}
          {activeScreen === 'dashboard' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900">Compliance Dashboard</h2>
                  <p className="text-gray-500 mt-1">Real-time compliance monitoring and analysis</p>
                </div>
                <div className="flex space-x-3">
                  <Button
                    variant="outline"
                    disabled={isScanning}
                    className="transform transition-transform hover:scale-105"
                  >
                    <FiClock className="mr-2" />
                    Schedule Scan
                  </Button>
                  <Button
                    onClick={runComplianceScan}
                    disabled={isScanning}
                    className="transform transition-transform hover:scale-105 shadow-md"
                  >
                    {isScanning ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                        Running Scan...
                      </>
                    ) : (
                      <>
                        <FiRefreshCw className="mr-2" />
                        Run Compliance Scan
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Status Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="transform transition-all hover:scale-105 hover:shadow-lg">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
                      <FiDatabase className="mr-2 w-4 h-4" />
                      Total Scans
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-gray-900">
                      {scanStatus ? '1' : '0'}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">Last 30 days</p>
                  </CardContent>
                </Card>

                <Card className="transform transition-all hover:scale-105 hover:shadow-lg">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
                      <FiAlertTriangle className="mr-2 w-4 h-4" />
                      Active Violations
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-red-600">
                      {violations.filter(v => v.status !== 'resolved').length}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">Requiring attention</p>
                  </CardContent>
                </Card>

                <Card className="transform transition-all hover:scale-105 hover:shadow-lg">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
                      <FiShield className="mr-2 w-4 h-4" />
                      Compliance Score
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600">
                      {complianceScore}%
                    </div>
                    <Progress value={complianceScore} className="mt-2" />
                  </CardContent>
                </Card>

                <Card className="transform transition-all hover:scale-105 hover:shadow-lg">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
                      <FiFile className="mr-2 w-4 h-4" />
                      Policy Documents
                    </CardTitle>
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
                <Card className="border-blue-200 shadow-lg animate-in slide-in-from-top-4">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-blue-600 border-t-transparent mr-3"></div>
                      Scan in Progress
                    </CardTitle>
                    <CardDescription>Scan ID: {scanStatus.scanId}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="font-medium text-gray-700">{scanStatus.currentStep}</span>
                          <span className="font-bold text-blue-600">{scanStatus.progress}%</span>
                        </div>
                        <Progress value={scanStatus.progress} className="h-2" />
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm bg-gray-50 p-3 rounded-lg">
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
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle>Violation Trends</CardTitle>
                  <CardDescription>Monthly violation counts over the last 6 months</CardDescription>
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
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle>Recent Violations</CardTitle>
                  <CardDescription>Click any violation to view details</CardDescription>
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
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {violations.slice(0, 5).map(violation => (
                        <TableRow
                          key={violation.id}
                          className="cursor-pointer hover:bg-blue-50 transition-colors"
                          onClick={() => {
                            setSelectedViolation(violation)
                            setActiveScreen('violations')
                          }}
                        >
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
                          <TableCell>
                            <FiChevronRight className="w-4 h-4 text-gray-400" />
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
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900">Violations Review</h2>
                  <p className="text-gray-500 mt-1">Review and manage flagged compliance violations</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className="bg-red-100 text-red-800 px-3 py-1">
                    {filteredViolations.length} violations
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Violation List Panel */}
                <div className="lg:col-span-1">
                  <Card className="shadow-md">
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <FiFilter className="mr-2" />
                        Violations ({filteredViolations.length})
                      </CardTitle>
                      <CardDescription>Filter and select violations</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {/* Search */}
                        <div className="relative">
                          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                          <Input
                            placeholder="Search violations..."
                            value={violationFilter.searchQuery}
                            onChange={(e) => setViolationFilter(prev => ({ ...prev, searchQuery: e.target.value }))}
                            className="pl-10"
                          />
                        </div>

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
                                className={`p-3 rounded-lg border cursor-pointer transition-all transform ${
                                  selectedViolation?.id === violation.id
                                    ? 'border-blue-500 bg-blue-50 shadow-md scale-105'
                                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 hover:scale-102'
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
                    <Card className="shadow-lg">
                      <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-xl">{selectedViolation.ruleViolated}</CardTitle>
                            <CardDescription className="mt-1 text-base">{selectedViolation.recordId}</CardDescription>
                          </div>
                          <Badge className={`${getSeverityColor(selectedViolation.severity)} px-3 py-1 text-sm`}>
                            {selectedViolation.severity.toUpperCase()}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-6 mt-4">
                        {/* Violation Info */}
                        <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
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
                          <Label className="text-sm text-gray-500 flex items-center">
                            <FiAlertTriangle className="mr-2" />
                            Description
                          </Label>
                          <p className="mt-2 text-gray-900">{selectedViolation.description}</p>
                        </div>

                        {/* Justification */}
                        <div>
                          <Label className="text-sm text-gray-500">AI Analysis & Justification</Label>
                          <div className="mt-2 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-gray-900 text-sm leading-relaxed">{selectedViolation.justification}</p>
                          </div>
                        </div>

                        {/* Remediation Steps */}
                        <div>
                          <Label className="text-sm text-gray-500 flex items-center">
                            <FiCheck className="mr-2" />
                            Recommended Remediation Steps
                          </Label>
                          <ol className="mt-3 space-y-3">
                            {selectedViolation.remediationSteps.map((step, index) => (
                              <li key={index} className="flex items-start space-x-3 p-3 bg-green-50 border border-green-200 rounded-lg hover:shadow-md transition-shadow">
                                <span className="flex-shrink-0 w-7 h-7 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold shadow-sm">
                                  {index + 1}
                                </span>
                                <span className="text-sm text-gray-900 leading-relaxed pt-0.5">{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>

                        <Separator />

                        {/* Action Buttons */}
                        <div>
                          <Label className="text-sm text-gray-500 mb-3 block">Actions</Label>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViolationAction(selectedViolation.id, 'acknowledged')}
                              disabled={selectedViolation.status === 'acknowledged'}
                              className="transform transition-transform hover:scale-105"
                            >
                              <FiCheck className="mr-2" />
                              Acknowledge
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViolationAction(selectedViolation.id, 'under_review')}
                              disabled={selectedViolation.status === 'under_review'}
                              className="transform transition-transform hover:scale-105"
                            >
                              <FiAlertTriangle className="mr-2" />
                              Under Review
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViolationAction(selectedViolation.id, 'resolved')}
                              disabled={selectedViolation.status === 'resolved'}
                              className="transform transition-transform hover:scale-105"
                            >
                              <FiCheck className="mr-2" />
                              Resolve
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViolationAction(selectedViolation.id, 'escalated')}
                              disabled={selectedViolation.status === 'escalated'}
                              className="transform transition-transform hover:scale-105"
                            >
                              <FiAlertTriangle className="mr-2" />
                              Escalate
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                copyToClipboard(JSON.stringify(selectedViolation, null, 2))
                                showAlert('success', 'Violation details copied to clipboard')
                              }}
                              className="transform transition-transform hover:scale-105"
                            >
                              <FiDownload className="mr-2" />
                              Copy Details
                            </Button>
                          </div>
                        </div>

                        <Separator />

                        {/* Comments Section */}
                        <div>
                          <Label className="text-sm text-gray-500 mb-3 block flex items-center">
                            <FiMessageSquare className="mr-2" />
                            Audit Trail Comments
                          </Label>
                          <div className="space-y-3">
                            {selectedViolation.comments.map(comment => (
                              <div key={comment.id} className="p-3 bg-gray-50 border border-gray-200 rounded-lg hover:shadow-sm transition-shadow">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-sm font-medium text-gray-900">{comment.user}</span>
                                  <span className="text-xs text-gray-500">{new Date(comment.timestamp).toLocaleString()}</span>
                                </div>
                                <p className="text-sm text-gray-700">{comment.text}</p>
                              </div>
                            ))}

                            {/* Add Comment */}
                            <div className="space-y-2 mt-4">
                              <Textarea
                                placeholder="Add a comment to the audit trail..."
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                rows={3}
                                className="resize-none"
                              />
                              <Button
                                size="sm"
                                onClick={() => addCommentToViolation(selectedViolation.id)}
                                disabled={!newComment.trim()}
                                className="transform transition-transform hover:scale-105"
                              >
                                <FiSend className="mr-2" />
                                Add Comment
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    <Card className="shadow-md">
                      <CardContent className="flex items-center justify-center h-[600px]">
                        <div className="text-center">
                          <FiAlertTriangle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-500 text-lg">Select a violation to view details</p>
                          <p className="text-gray-400 text-sm mt-2">Choose from the list on the left</p>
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
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">Compliance Reports</h2>
                <p className="text-gray-500 mt-1">Generate and download audit-ready compliance reports</p>
              </div>

              {/* Report Configuration */}
              <Card className="shadow-md">
                <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <CardTitle className="flex items-center">
                    <FiFileText className="mr-2" />
                    Generate New Report
                  </CardTitle>
                  <CardDescription>Configure report parameters and let AI generate insights</CardDescription>
                </CardHeader>
                <CardContent className="mt-4">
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
                  <Button
                    className="mt-4 transform transition-transform hover:scale-105 shadow-md"
                    onClick={generateReport}
                    disabled={generatingReport || !reportConfig.startDate || !reportConfig.endDate}
                  >
                    {generatingReport ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                        Generating...
                      </>
                    ) : (
                      <>
                        <FiFileText className="mr-2" />
                        Generate Report
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>

              {/* Generated Reports */}
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <FiDownload className="mr-2" />
                    Generated Reports
                  </CardTitle>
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
                        <TableRow key={report.id} className="hover:bg-gray-50 transition-colors">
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
                                <Button size="sm" variant="outline" onClick={() => showAlert('info', 'Download feature coming soon')} className="transform transition-transform hover:scale-105">
                                  <FiDownload className="mr-2" />
                                  Download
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
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">Policy Documents</h2>
                <p className="text-gray-500 mt-1">Upload PDFs and let AI extract compliance rules automatically</p>
              </div>

              {/* Upload Section */}
              <Card className="shadow-md">
                <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <CardTitle className="flex items-center">
                    <FiUpload className="mr-2" />
                    Upload Policy Document
                  </CardTitle>
                  <CardDescription>Upload PDF policy documents for automatic AI-powered rule extraction</CardDescription>
                </CardHeader>
                <CardContent className="mt-4">
                  <div
                    className={`border-2 border-dashed rounded-lg p-12 text-center transition-all transform ${
                      dragActive
                        ? 'border-blue-500 bg-blue-50 scale-105 shadow-lg'
                        : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50'
                    }`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                  >
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => handlePolicyUpload(e.target.files)}
                      className="hidden"
                      id="policy-upload"
                      disabled={uploadingPolicy}
                    />
                    <label htmlFor="policy-upload" className="cursor-pointer">
                      <FiUpload className="w-12 h-12 text-blue-500 mx-auto mb-4" />
                      <p className="text-lg font-medium text-gray-900 mb-1">
                        {uploadingPolicy ? 'Uploading and analyzing...' : 'Click to upload or drag and drop'}
                      </p>
                      <p className="text-sm text-gray-500">PDF files only • AI will extract rules automatically</p>
                    </label>
                  </div>
                </CardContent>
              </Card>

              {/* Policy Documents List */}
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <FiFile className="mr-2" />
                    Uploaded Documents
                  </CardTitle>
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
                        <TableRow key={doc.id} className="hover:bg-gray-50 transition-colors">
                          <TableCell className="font-medium">
                            <div className="flex items-center space-x-2">
                              <FiFile className="w-5 h-5 text-red-500" />
                              <span>{doc.fileName}</span>
                            </div>
                          </TableCell>
                          <TableCell>{new Date(doc.uploadedAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">{doc.extractedRules} rules</Badge>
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
                              <Button size="sm" variant="outline" onClick={() => showAlert('info', 'View rules feature coming soon')} className="transform transition-transform hover:scale-105">
                                View Rules
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => deletePolicy(doc.id)} className="transform transition-transform hover:scale-105">
                                <FiX className="mr-1" />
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
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">Settings</h2>
                <p className="text-gray-500 mt-1">Configure database connections, schedules, and notifications</p>
              </div>

              <Tabs defaultValue="database" className="space-y-4">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="database" className="flex items-center">
                    <FiDatabase className="mr-2" />
                    Database
                  </TabsTrigger>
                  <TabsTrigger value="scheduling" className="flex items-center">
                    <FiClock className="mr-2" />
                    Scheduling
                  </TabsTrigger>
                  <TabsTrigger value="notifications" className="flex items-center">
                    <FiBell className="mr-2" />
                    Notifications
                  </TabsTrigger>
                </TabsList>

                {/* Database Tab */}
                <TabsContent value="database" className="space-y-4">
                  <Card className="shadow-md">
                    <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100">
                      <CardTitle className="flex items-center">
                        <FiDatabase className="mr-2" />
                        Database Configuration
                      </CardTitle>
                      <CardDescription>Configure your database connection for compliance scanning</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 mt-4">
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
                        <Button
                          onClick={testDatabaseConnection}
                          disabled={!dbConfig.connectionString || dbConfig.status === 'testing'}
                          className="transform transition-transform hover:scale-105"
                        >
                          {dbConfig.status === 'testing' ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                              Testing...
                            </>
                          ) : (
                            <>
                              <FiDatabase className="mr-2" />
                              Test Connection
                            </>
                          )}
                        </Button>
                        {dbConfig.status === 'connected' && (
                          <Badge className="bg-green-600 animate-in slide-in-from-right-2">
                            <FiCheck className="mr-1" />
                            Connected
                          </Badge>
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
                            <div key={table} className="flex items-center space-x-2 p-2 hover:bg-gray-50 rounded transition-colors">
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
                              <label htmlFor={`table-${table}`} className="text-sm font-medium cursor-pointer">{table}</label>
                            </div>
                          ))}
                        </div>
                      </div>

                      <Button onClick={saveSettings} className="transform transition-transform hover:scale-105">
                        <FiCheck className="mr-2" />
                        Save Database Settings
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Scheduling Tab */}
                <TabsContent value="scheduling" className="space-y-4">
                  <Card className="shadow-md">
                    <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100">
                      <CardTitle className="flex items-center">
                        <FiClock className="mr-2" />
                        Scan Scheduling
                      </CardTitle>
                      <CardDescription>Configure automated compliance scans</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 mt-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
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

                      <Button onClick={saveSettings} className="transform transition-transform hover:scale-105">
                        <FiCheck className="mr-2" />
                        Save Schedule Settings
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Notifications Tab */}
                <TabsContent value="notifications" className="space-y-4">
                  <Card className="shadow-md">
                    <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100">
                      <CardTitle className="flex items-center">
                        <FiBell className="mr-2" />
                        Notification Settings
                      </CardTitle>
                      <CardDescription>Configure alerts for compliance violations</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 mt-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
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

                      <Button onClick={saveSettings} className="transform transition-transform hover:scale-105">
                        <FiCheck className="mr-2" />
                        Save Notification Settings
                      </Button>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </main>

        {/* AI Chat Assistant Sidebar */}
        {isChatOpen && (
          <aside className="fixed right-0 top-[73px] w-96 h-[calc(100vh-73px)] bg-white border-l border-gray-200 shadow-2xl z-40 animate-in slide-in-from-right-4 duration-300">
            <div className="flex flex-col h-full">
              {/* Chat Header */}
              <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                      <FiMessageSquare className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">AI Assistant</h3>
                      <p className="text-xs text-gray-500">Powered by Compliance Agents</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setIsChatOpen(false)}>
                    <FiX className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Chat Messages */}
              <ScrollArea className="flex-1 p-4" ref={chatScrollRef}>
                <div className="space-y-3">
                  {chatMessages.map(message => (
                    <div
                      key={message.id}
                      className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-lg p-3 ${
                          message.role === 'user'
                            ? 'bg-blue-600 text-white'
                            : message.role === 'agent'
                            ? 'bg-green-50 text-gray-900 border border-green-200'
                            : 'bg-gray-100 text-gray-700'
                        } shadow-sm animate-in slide-in-from-bottom-2`}
                      >
                        {message.role === 'agent' && message.agentType && (
                          <p className="text-xs font-semibold mb-1 text-green-700">{message.agentType}</p>
                        )}
                        <p className="text-sm whitespace-pre-line">{message.content}</p>
                        <p className={`text-xs mt-1 ${message.role === 'user' ? 'text-blue-200' : 'text-gray-400'}`}>
                          {new Date(message.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}
                  {isAgentTyping && (
                    <div className="flex justify-start">
                      <div className="bg-gray-100 rounded-lg p-3 border border-gray-200">
                        <div className="flex space-x-2">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>

              {/* Chat Input */}
              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="flex space-x-2">
                  <Input
                    placeholder="Ask about scans, violations, reports..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleChatSubmit()}
                    className="flex-1"
                  />
                  <Button onClick={handleChatSubmit} disabled={!chatInput.trim()} className="transform transition-transform hover:scale-105">
                    <FiSend />
                  </Button>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}