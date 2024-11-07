const vscode = require('vscode');
const path = require('path');

function activate(context) {
  console.log('JavaListenerFinder extension activated');

  // Register the link provider for XML files
  context.subscriptions.push(
    vscode.languages.registerDocumentLinkProvider('xml', {
      provideDocumentLinks(document, token) {
        const links = [];
        
        // Iterate over all lines to find the styleSheetName attributes
        for (let i = 0; i < document.lineCount; i++) {
          const lineText = document.lineAt(i).text;
          const match = lineText.match(/styleSheetName="([^"]+?)"/);
          
          if (match) {
            const filePath = match[1];
            console.log('Found styleSheetName:', filePath);

            // Adjust start and end positions for the link (16 to account for 'styleSheetName="')
            const startPos = new vscode.Position(i, match.index + 16); // 16 chars for 'styleSheetName="'
            const endPos = new vscode.Position(i, match.index + 16 + match[1].length); // End of the file path
            const range = new vscode.Range(startPos, endPos);

            // Create a DocumentLink and pass the filePath in the command
            const documentLink = new vscode.DocumentLink(
              range,
              vscode.Uri.parse(`command:javalistenerfinder.goToStyleSheet?` + encodeURIComponent(JSON.stringify({ filePath })))
            );
            links.push(documentLink);
          }
        }

        return links;
      }
    })
  );

  // Register the goToStyleSheet command
  let disposable = vscode.commands.registerCommand('javalistenerfinder.goToStyleSheet', (args) => {
    console.log('Command "goToStyleSheet" invoked');

	console.log('args:', args);
    
    // Ensure the args and filePath are received correctly
    if (!args || !args.filePath) {
      console.error('No file path received in command arguments');
      vscode.window.showErrorMessage('No file path provided');
      return;
    }

    const filePath = decodeURIComponent(args.filePath); // Decode the file path
    console.log('Received file path:', filePath);

    // Call the function to find and open the file by name
    findAndOpenFileByPartialPath(filePath);
  });

  context.subscriptions.push(disposable);
}

// Function to find and open a file by filename only
function findAndOpenFileByPartialPath(partialPath) {
  console.log('Searching for file with name:', partialPath);

  // Extract just the filename without any directories
  const fileName = path.basename(partialPath);
  console.log('Extracted filename:', fileName);

  // Find the files in the workspace
  vscode.workspace.findFiles(`**/${fileName}`, '**/node_modules/**').then(files => {
    console.log('Found files:', files);

    if (files.length === 0) {
      console.error(`No file matching ${fileName} found in workspace.`);
      vscode.window.showErrorMessage(`File named ${fileName} not found in workspace.`);
    } else if (files.length === 1) {
      console.log('Single match found, opening file:', files[0].fsPath);
      vscode.workspace.openTextDocument(files[0]).then(doc => {
        vscode.window.showTextDocument(doc);
      }).catch(err => {
        console.error('Error opening file:', err);
        vscode.window.showErrorMessage('Error opening file: ' + err.message);
      });
    } else {
      console.log('Multiple matches found for filename, prompting user to select');
      vscode.window.showQuickPick(files.map(f => f.fsPath)).then(selectedPath => {
        if (selectedPath) {
          console.log('User selected path:', selectedPath);
          vscode.workspace.openTextDocument(vscode.Uri.file(selectedPath)).then(doc => {
            vscode.window.showTextDocument(doc);
          }).catch(err => {
            console.error('Error opening selected file:', err);
            vscode.window.showErrorMessage('Error opening file: ' + err.message);
          });
        } else {
          console.log('No file selected by user');
        }
      }).catch(err => {
        console.error('Error with quick pick selection:', err);
        vscode.window.showErrorMessage('Error with quick pick: ' + err.message);
      });
    }
  }).catch(err => {
    console.error('Error searching for files:', err);
    vscode.window.showErrorMessage('Error searching for files: ' + err.message);
  });
}

function deactivate() {
  console.log('JavaListenerFinder extension deactivated');
}

module.exports = {
  activate,
  deactivate
};
