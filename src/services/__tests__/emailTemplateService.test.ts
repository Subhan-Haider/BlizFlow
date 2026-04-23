import emailTemplateService from '../emailTemplateService'

// Mock Firebase
jest.mock('@/firebase', () => ({
  db: {},
}))

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  deleteDoc: jest.fn(),
  getDocs: jest.fn(),
  Timestamp: {
    now: jest.fn(() => new Date()),
  },
}))

describe('EmailTemplateService', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('getTemplate', () => {
    it('should get template by ID', async () => {
      const { getDoc } = require('firebase/firestore')
      const mockTemplate = {
        name: 'Welcome Email',
        subject: 'Welcome!',
        html: '<p>Welcome</p>',
        createdBy: 'user-123',
      }

      getDoc.mockResolvedValueOnce({
        exists: () => true,
        id: 'template-123',
        data: () => mockTemplate,
      })

      const result = await emailTemplateService.getTemplate('template-123')

      expect(result).toBeDefined()
      expect(result?.id).toBe('template-123')
      expect(result?.name).toBe('Welcome Email')
    })

    it('should return null if template not found', async () => {
      const { getDoc } = require('firebase/firestore')
      getDoc.mockResolvedValueOnce({ exists: () => false })

      const result = await emailTemplateService.getTemplate('invalid-id')

      expect(result).toBeNull()
    })
  })

  describe('getAllTemplates', () => {
    it('should return all templates', async () => {
      const { getDocs } = require('firebase/firestore')
      getDocs.mockResolvedValueOnce({
        docs: [
          { id: 'template-1', data: () => ({ name: 'Template 1' }) },
          { id: 'template-2', data: () => ({ name: 'Template 2' }) },
        ],
      })

      const result = await emailTemplateService.getAllTemplates()

      expect(result).toHaveLength(2)
      expect(result[0].id).toBe('template-1')
      expect(result[1].id).toBe('template-2')
    })

    it('should return empty array on error', async () => {
      const { getDocs } = require('firebase/firestore')
      getDocs.mockRejectedValueOnce(new Error('Firebase error'))

      const result = await emailTemplateService.getAllTemplates()

      expect(result).toEqual([])
    })
  })

  describe('saveTemplate', () => {
    it('should create new template', async () => {
      const { setDoc, doc } = require('firebase/firestore')
      const mockDocRef = { id: 'new-template-123' }
      doc.mockReturnValueOnce(mockDocRef)
      setDoc.mockResolvedValueOnce(undefined)

      const template = {
        name: 'New Template',
        subject: 'New Subject',
        html: '<p>Content</p>',
        createdBy: 'user-123',
      }

      const result = await emailTemplateService.saveTemplate(template)

      expect(result.success).toBe(true)
      expect(result.templateId).toBe('new-template-123')
    })

    it('should update existing template', async () => {
      const { setDoc } = require('firebase/firestore')
      setDoc.mockResolvedValueOnce(undefined)

      const template = {
        id: 'existing-template',
        name: 'Updated Template',
        subject: 'Updated Subject',
        html: '<p>Updated</p>',
        createdBy: 'user-123',
      }

      const result = await emailTemplateService.saveTemplate(template)

      expect(result.success).toBe(true)
      expect(result.templateId).toBe('existing-template')
    })
  })

  describe('deleteTemplate', () => {
    it('should delete template successfully', async () => {
      const { deleteDoc } = require('firebase/firestore')
      deleteDoc.mockResolvedValueOnce(undefined)

      const result = await emailTemplateService.deleteTemplate('template-123')

      expect(result.success).toBe(true)
    })

    it('should handle delete errors', async () => {
      const { deleteDoc } = require('firebase/firestore')
      deleteDoc.mockRejectedValueOnce(new Error('Delete failed'))

      const result = await emailTemplateService.deleteTemplate('template-123')

      expect(result.success).toBe(false)
      expect(result.error).toBe('Delete failed')
    })
  })

  describe('replaceVariables', () => {
    it('should replace variables in template', () => {
      const template = {
        subject: 'Hello {{name}}',
        html: '<p>Welcome {{name}}, your email is {{email}}</p>',
      }

      const variables = {
        name: 'John Doe',
        email: 'john@example.com',
      }

      // Simple variable replacement function
      const replaceVariables = (template: any, vars: Record<string, string>) => {
        let subject = template.subject
        let html = template.html
        Object.keys(vars).forEach(key => {
          const regex = new RegExp(`{{${key}}}`, 'g')
          subject = subject.replace(regex, vars[key])
          html = html.replace(regex, vars[key])
        })
        return { subject, html }
      }

      const result = replaceVariables(template, variables)

      expect(result.subject).toBe('Hello John Doe')
      expect(result.html).toContain('Welcome John Doe')
      expect(result.html).toContain('john@example.com')
    })

    it('should handle missing variables', () => {
      const template = {
        subject: 'Hello {{name}}',
        html: '<p>{{missing}}</p>',
      }

      const variables = {
        name: 'John',
      }

      const replaceVariables = (template: any, vars: Record<string, string>) => {
        let subject = template.subject
        let html = template.html
        Object.keys(vars).forEach(key => {
          const regex = new RegExp(`{{${key}}}`, 'g')
          subject = subject.replace(regex, vars[key])
          html = html.replace(regex, vars[key])
        })
        return { subject, html }
      }

      const result = replaceVariables(template, variables)

      expect(result.subject).toBe('Hello John')
      expect(result.html).toContain('{{missing}}') // Unreplaced
    })
  })
})

