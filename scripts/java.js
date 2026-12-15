import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const output = '.data/java'
mkdirSync(output, { recursive: true })
execFileSync('javac', ['-encoding', 'UTF-8', '--release', '21', '-d', output,
  ...['Algorithms', 'Designs', 'PracticeTest'].map(file => `public/java/${file}.java`)], { stdio: 'inherit' })
execFileSync('java', ['-ea', '-cp', output, 'PracticeTest'], { stdio: 'inherit' })
