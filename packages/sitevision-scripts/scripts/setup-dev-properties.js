import fs from 'fs-extra';
import path from 'path';
import inquirer from 'inquirer';
import * as properties from '../util/properties.js';
import { questions } from '../config/setup-questions.js';

(function () {
  let existingDevProperties;
  let setupQuestions = questions.filter(
    (q) => !['type', 'useI18n', 'createTestFiles', 'description', 'author'].includes(q.name)
  );

  try {
    existingDevProperties = properties.getDevProperties();
  } catch (e) {
    // does not exist
  }

  if (existingDevProperties) {
    setupQuestions = setupQuestions.map((question) => {
      if (question.name === 'addSigningCredentials') {
        return {
          ...question,
          default: Boolean(
            existingDevProperties.signUsername ||
              existingDevProperties.certificateName
          ),
        };
      }

      if (existingDevProperties[question.name]) {
        return {
          ...question,
          default: existingDevProperties[question.name],
        };
      }

      return question;
    });
  }

  inquirer
    .prompt(setupQuestions)
    .then(
      ({
        domain,
        siteName,
        addonName,
        username,
        password,
        signUsername,
        certificateName,
        useHTTPForDevDeploy,
      }) => {
        console.clear();

        fs.writeFileSync(
          path.resolve(properties.DEV_PROPERTIES_PATH),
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
      }
    );
})();
