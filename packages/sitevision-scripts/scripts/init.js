import fs from 'fs-extra';
import path from 'path';
import inquirer from 'inquirer';
import chalk from 'chalk';
import * as properties from '../util/properties.js';
import { templatifyFile } from '../util/templatify.js';
import { walkFiles } from '../util/walkFiles.js';
import { questions } from '../config/setup-questions.js';
import spawn from 'cross-spawn';
import { getDirname } from '../util/dirname.js';

const getManifestType = (type) => {
  if (type.startsWith('web')) {
    return 'WebApp';
  }

  if (type.startsWith('widget')) {
    return 'Widget';
  }

  if (type.startsWith('rest')) {
    return 'RESTApp';
  }

  if (type.startsWith('mcpServer')) {
    return 'MCPServer';
  }

  throw new Error(`Unknown app type: ${type}`);
};

const copyTemplateFiles = (type, options) => {
  console.log('Copying template files');
  // Widgets and WebApps use the same template setup, no need to duplicate folder structure
  const templateType = type.replace(/widget/, 'web');
  const templatePath = path.resolve(
    getDirname(import.meta.url),
    '..',
    'template'
  );

  fs.copySync(path.resolve(templatePath, templateType), '.');
  fs.copySync(path.resolve(templatePath, 'common'), '.');

  // Can be used to replace stuff in the templates,
  // one option would be to gather info for the manifest and populate it
  walkFiles('.', (filePath) => templatifyFile(filePath, options), [
    'node_modules',
  ]);

  // Can't name the file .gitignore https://github.com/npm/npm/issues/1862
  fs.moveSync('gitignore', '.gitignore');

  if (!options.clientRendering) {
    const mainName = options.typescript ? 'main.tsx' : 'main.js';
    fs.removeSync(path.join('src', mainName));
  }

  if (!options.useI18n) {
    fs.removeSync('i18n');
  }

  if (!options.createTestFiles) {
    const setupTestsName = options.typescript ? 'setupTests.ts' : 'setupTests.js';
    const appTestName = options.typescript ? 'App.test.tsx' : 'App.test.js';

    fs.removeSync(path.join('src', setupTestsName));
    fs.removeSync(path.join('src', 'components', 'App', appTestName));
  }
};

const writePackageJson = (content) => {
  fs.writeFileSync(
    properties.PACKAGE_JSON_PATH,
    JSON.stringify(content, null, 2)
  );
};

const getCommonPackageProperties = ({ createTestFiles = true } = {}) => {
  const appPackage = properties.getPackageJson();
  appPackage.scripts = {
    build: 'sitevision-scripts build',
    'create-addon': 'sitevision-scripts create-addon',
    'deploy-prod': 'sitevision-scripts deploy-prod',
    sign: 'sitevision-scripts sign',
    dev: 'sitevision-scripts dev',
    'setup-dev-properties': 'sitevision-scripts setup-dev-properties',
  };

  if (createTestFiles) {
    appPackage.scripts.test = 'sitevision-scripts test';
  }

  return appPackage;
};

const updatePackageJsonReact = (typescript, createTestFiles) => {
  const appPackage = getCommonPackageProperties({ createTestFiles });
  const extendsArr = [
    '@sitevision/eslint-config-recommended',
    '@sitevision/eslint-config-webapp-react',
  ];

  if (typescript) {
    extendsArr.push('@sitevision/eslint-config-typescript');
  }

  appPackage.eslintConfig = {
    extends: extendsArr,
  };

  appPackage.prettier = {};
  appPackage.postcss = {
    plugins: ['autoprefixer'],
  };

  writePackageJson(appPackage);
};

const updatePackageJsonBundledRest = (typescript) => {
  const appPackage = getCommonPackageProperties({ createTestFiles: false });
  const extendsArr = ['@sitevision/eslint-config-recommended'];

  if (typescript) {
    extendsArr.push('@sitevision/eslint-config-typescript');
  }

  appPackage.eslintConfig = {
    extends: extendsArr,
  };

  appPackage.prettier = {};

  writePackageJson(appPackage);
};

const installWebAppDependencies = (appPath, reactVersion, typescript, createTestFiles) => {
  const dependencies = [
    `react@${reactVersion}`,
    `react-dom@${reactVersion}`,
    '@sitevision/api',
  ];

  if (typescript) {
    dependencies.push(
      `@types/react@${reactVersion}`,
      `@types/react-dom@${reactVersion}`
    );
  } else {
    dependencies.push('prop-types');
  }

  spawn.sync('npm', ['install', ...dependencies], {
    stdio: 'inherit',
    cwd: appPath,
  });

  if (createTestFiles) {
    const devDependencies = [
      '@testing-library/react',
      '@testing-library/dom',
      '@testing-library/jest-dom',
    ];

    if (typescript) {
      devDependencies.push('@types/jest');
    }

    spawn.sync('npm', ['install', '--save-dev', ...devDependencies], {
      stdio: 'inherit',
      cwd: appPath,
    });
  }
};

const installServerAppDependencies = (appPath) => {
  spawn.sync('npm', ['install', '@sitevision/api'], {
    stdio: 'inherit',
    cwd: appPath,
  });
};

const simplifyVersionNumber = (rawVersion) =>
  rawVersion
    .match(/(\d+)\.(\d+)\.(\d+)-?([a-zA-Z-\d.]*)\+?([a-zA-Z-\d.]*)/)
    .splice(1, 3)
    .join('.');

export default async ({ appPath, appName }) => {
  console.clear();

  inquirer
    .prompt(questions)
    .then(
      ({
        type,
        domain,
        siteName,
        addonName,
        description,
        author,
        username,
        password,
        signUsername,
        certificateName,
        typescript,
        serverSideOnly,
        useI18n = true,
        createTestFiles = true,
        useHTTPForDevDeploy,
        reactVersion = 18,
      }) => {
        console.clear();

        fs.writeFileSync(
          path.resolve(appPath, properties.DEV_PROPERTIES_PATH),
          JSON.stringify(
            {
              domain,
              siteName,
              addonName,
              username,
              password,
              signUsername,
              certificateName,
              useHTTPForDevDeploy,
            },
            null,
            2
          )
        );

        type = typescript ? `${type}-typescript` : type;

        console.log(`Initializing Sitevision ${type} app`, appName);
        const templateOptions = {
          appName,
          addonName,
          description,
          author,
        };

        switch (type) {
          case 'web-react':
          case 'web-react-typescript':
          case 'widget-react':
          case 'widget-react-typescript': {
            updatePackageJsonReact(typescript, createTestFiles);
            installWebAppDependencies(appPath, reactVersion, typescript, createTestFiles);
            templateOptions.typescript = typescript;
            templateOptions.clientRendering = !serverSideOnly;
            templateOptions.useI18n = useI18n;
            templateOptions.createTestFiles = createTestFiles;
            templateOptions.reactVersion = simplifyVersionNumber(
              properties.getPackageJson().dependencies.react
            );
            templateOptions.manifestType = getManifestType(type);
            templateOptions.widget = type.startsWith('widget');
            break;
          }
          case 'rest-bundled':
          case 'rest-bundled-typescript': {
            updatePackageJsonBundledRest(typescript);
            installServerAppDependencies(appPath);
            break;
          }
          case 'mcpServer':
          case 'mcpServer-typescript': {
            updatePackageJsonBundledRest(typescript);
            installServerAppDependencies(appPath);
            templateOptions.manifestType = getManifestType(type);
            break;
          }
          default: {
            throw new Error(`Unsupported app type: ${type}`);
          }
        }

        copyTemplateFiles(type, templateOptions);

        console.log(
          'Your app has been created just',
          chalk.blue(`cd ${appName}`)
        );
      }
    );
};
