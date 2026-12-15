import express from 'express'
import { randomUUID } from 'node:crypto'
import { application } from '../../server/app.js'

const { app, server } = await application({
  secret: randomUUID(), adminEmail: 'admin@example.test', adminPassword: 'browser-test-only',
  testWorkspace: true, requireAuth: true
})
app.use(express.static('dist'))
server.listen(5179, '127.0.0.1')
