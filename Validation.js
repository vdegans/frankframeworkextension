const vscode = require('vscode');
const { findListenerInWorkspace } = require('./FindReferences'); // Import the findListenerInWorkspace function

const diagnosticCollection = vscode.languages.createDiagnosticCollection('senderValidation');

/**
 * Validates that a listener exists for the given sender (e.g., IbisLocalSender).
 * @param {string} senderName - The name of the sender to validate.
 * @param {vscode.TextDocument} document - The document to check in.
 * @returns {Promise<vscode.Diagnostic|null>} - Returns a diagnostic if no listener is found, otherwise null.
 */
async function validateSenderWarning(senderName, document) {
    // Check if listener exists for the sender name
    const listenerExists = await findListenerInWorkspace(senderName);

    if (!listenerExists) {
        console.log(`No listener found for sender: "${senderName}"`);

        // Create and return a diagnostic warning
        const pattern = '<IbisLocalSender [^>]*javaListener="([^"]+)"';
        const senderRegex = new RegExp(pattern, 'g');  // Now using new RegExp()
        const match = senderRegex.exec(document.getText());

        if (match) {
            const range = new vscode.Range(
                document.positionAt(match.index),
                document.positionAt(match.index + match[0].length)
            );

            var diagnostic = new vscode.Diagnostic(
                range,
                `No listener found for sender: "${senderName}"`,
                vscode.DiagnosticSeverity.Warning
            );
        
            return diagnostic;
        }
    }

    return null;
}

/**
 * Validates the entire document by checking all IbisLocalSender tags.
 * @param {vscode.TextDocument} document - The document to validate.
 */
async function validateDocument(document) {
    const text = document.getText();

    const pattern = '<IbisLocalSender [^>]*javaListener="([^"]+)"';
    const senderRegex = new RegExp(pattern, 'g');  // Now using new RegExp()
    let diagnostics = [];

    let match;
    while ((match = senderRegex.exec(text)) !== null) {
        // match[1] contains the javalistener name
        const listenerName = match[1];

        // Log the javalistener attribute
        const diagnostic = await validateSenderWarning(listenerName, document);  // Await here to get the diagnostic

        if (diagnostic) {
            diagnostics.push(diagnostic);  // Only add if a warning was created
        }
    }

    // Set the diagnostics for the current document
    diagnosticCollection.set(document.uri, diagnostics);
    console.log(`Diagnostics set: ${diagnostics.length} warnings`);
}

/**
 * Registers the sender validation logic with VSCode.
 * @param {vscode.ExtensionContext} context - The extension context.
 */
async function registerSenderWarning(context) {
    context.subscriptions.push(diagnosticCollection);

    // Register diagnostics
    vscode.workspace.onDidOpenTextDocument(document => {
        if (document.languageId === 'xml') {
            validateDocument(document);
        }
    });

    vscode.workspace.onDidChangeTextDocument(event => {
        if (event.document.languageId === 'xml') {
            validateDocument(event.document);
        }
    });

    vscode.workspace.onDidCloseTextDocument(document => {
        diagnosticCollection.delete(document.uri);
    });
}

module.exports = { registerSenderWarning };
