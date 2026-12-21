export const questions = [
  {
    name: 'type',
    message: 'What type of app do you want to create?',
    type: 'list',
    choices: [
      { name: 'WebApp (React)', value: 'web-react' },
      { name: 'RESTApp', value: 'rest-bundled' },
      { name: 'MCPServer', value: 'mcpServer' },
      { name: 'Widget (React)', value: 'widget-react' },
    ],
  },
  {
    name: 'reactVersion',
    message: 'Which version of React do you want to use?',
    type: 'list',
    choices: [
      { name: '18.x', value: '18' },
      { name: '19.x', value: '19' },
    ],
    when: (answers) => false && /web-react|widget-react/.test(answers.type),
  },
  {
    name: 'typescript',
    message: 'Do you want to use TypeScript?',
    type: 'confirm',
    default: false,
    when: (answers) =>
      /web-react|rest-bundled|mcpServer|widget-react/.test(answers.type),
  },
  {
    name: 'serverSideOnly',
    message: 'Server-side rendering only?',
    type: 'confirm',
    default: false,
    when: (answers) => 'web-react' === answers.type,
  },
  {
    name: 'useI18n',
    message: 'Use i18n?',
    type: 'confirm',
    default: true,
    when: (answers) => /web-react|widget-react/.test(answers.type),
  },
  {
    name: 'createTestFiles',
    message: 'Create test files?',
    type: 'confirm',
    default: true,
    when: (answers) => /web-react|widget-react/.test(answers.type),
  },
  {
    name: 'domain',
    message: 'Development domain (www.example.com)',
  },
  {
    name: 'siteName',
    message: 'Development site name',
  },
  {
    name: 'addonName',
    message: 'Development addon name',
  },
  {
    name: 'description',
    message: 'Development addon description',
  },
  {
    name: 'author',
    message: 'Author',
  },
  {
    name: 'username',
    message: 'Username for development site',
  },
  {
    name: 'password',
    type: 'password',
    message: 'Password for development site',
  },
  {
    name: 'addSigningCredentials',
    message: 'Do you want to add signing credentials?',
    type: 'confirm',
    default: false,
  },
  {
    name: 'signUsername',
    message: 'Username for developer.sitevision.se',
    when: (answers) => answers.addSigningCredentials,
  },
  {
    name: 'certificateName',
    message: 'Certificate for developer.sitevision.se',
    when: (answers) => answers.addSigningCredentials,
  },
  {
    name: 'useHTTPForDevDeploy',
    message: 'Use (unsafe) HTTP for local deployment?',
    type: 'confirm',
    default: false,
  },
];
