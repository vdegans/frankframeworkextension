const vscode = require('vscode');

const diagnosticCollection = vscode.languages.createDiagnosticCollection('forwardValidation');

async function validateForwardPaths(document) {
  console.log('Validating all <Forward> paths in the document...');
  const text = document.getText();
  const forwardRegex = /<Forward [^>]*path="([^"]+)"/g;

  let match;
  const diagnostics = [];

  while ((match = forwardRegex.exec(text)) !== null) {
    const path = match[1];
    console.log(`Checking path: "${path}"`);

    const pipeLocation = findPipeInDocument(path, document); // Assuming findPipeInDocument is implemented
    if (!pipeLocation) {
      console.log(`No matching pipe found for path: "${path}"`);

      // Create a diagnostic for the unmatched path
      const range = new vscode.Range(
        document.positionAt(match.index),
        document.positionAt(match.index + match[0].length)
      );

      var diagnostic = new vscode.Diagnostic(
        range,
        `No pipe found with name: "${path}".`,
        vscode.DiagnosticSeverity.Warning
      );

      diagnostics.push(diagnostic);
    }
  }

  // Set the diagnostics for the current document
  diagnosticCollection.set(document.uri, diagnostics);
  console.log(`Diagnostics set: ${diagnostics.length} warnings`);
}

function findPipeInDocument(pipeName, document) {
  console.log(`Searching for pipe with name "${pipeName}"...`);
  const text = document.getText();
  const pipeRegex = new RegExp(`<[^>]*name="${pipeName}"[^>]*>`);
  const match = text.match(pipeRegex);

  if (match) {
    const index = match.index;
    const start = document.positionAt(index);
    const end = document.positionAt(index + match[0].length);
    console.log(`Found pipe "${pipeName}" at index ${index}`);
    return new vscode.Location(document.uri, new vscode.Range(start, end));
  }

  console.log(`Pipe "${pipeName}" not found`);
  return null;
}

// Provide definition for Forward path
function provideDefinitionForForwardPath(document, position) {
  const wordRange = document.getWordRangeAtPosition(position, /path="([^"]+)"/);
  if (wordRange) {
    const matchText = document.getText(wordRange);
    const match = matchText.match(/path="([^"]+)"/);

    if (match) {
      const path = match[1];
      console.log(`Clicked Forward path: "${path}"`);
      return findPipeInDocument(path, document);
    }
  }

  console.log('No valid Forward path clicked');
  return null;
}

function registerForwardValidationAndDefinitions(context) {
  context.subscriptions.push(diagnosticCollection);

  // Register diagnostics
  vscode.workspace.onDidOpenTextDocument(document => {
    if (document.languageId === 'xml') {
      validateForwardPaths(document);
    }
  });

  vscode.workspace.onDidChangeTextDocument(event => {
    if (event.document.languageId === 'xml') {
      validateForwardPaths(event.document);
    }
  });

  vscode.workspace.onDidCloseTextDocument(document => {
    diagnosticCollection.delete(document.uri);
  });

  // Register definition provider for Forward paths
  context.subscriptions.push(
    vscode.languages.registerDefinitionProvider('xml', {
      provideDefinition(document, position) {
        return provideDefinitionForForwardPath(document, position);
      }
    })
  );
}

module.exports = { registerForwardValidationAndDefinitions };
