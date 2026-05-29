const vscode = require('vscode');

async function findReferencesInWorkspace(listenerName) {
  console.log(`Searching for references to javaListener="${listenerName}" in workspace...`);

  const results = [];
  const files = await vscode.workspace.findFiles('**/*.xml', '**/node_modules/**'); // Adjust file search pattern as needed

  for (const file of files) {
    const document = await vscode.workspace.openTextDocument(file);
    const text = document.getText();

    // Regular expression to match `javaListener="listenerName"`
    const regex = new RegExp(`javaListener="${listenerName}"`, 'g');
    let match;

    while ((match = regex.exec(text)) !== null) {
      const startIndex = match.index;
      const endIndex = startIndex + match[0].length;

      // Convert the start and end indexes to positions in the document
      const range = new vscode.Range(
        document.positionAt(startIndex),
        document.positionAt(endIndex)
      );

      results.push(new vscode.Location(file, range));
    }
  }

  console.log(`Found ${results.length} references to javaListener="${listenerName}".`);
  return results;
}

/**
 * Searches the workspace for a JavaListener with the given name.
 * @param {string} listenerName - The name of the JavaListener to search for.
 * @returns {Promise<boolean>} - Resolves to true if the listener is found, otherwise false.
 */
function findListenerInWorkspace(listenerName) {
  console.log(`Searching for JavaListener "${listenerName}" in workspace...`);
  const listenerRegex = new RegExp(`<JavaListener [^>]*name="${listenerName}"[^>]*>`, 'g');

  return vscode.workspace.findFiles('**/*.xml', '**/node_modules/**').then(files => {
    return Promise.all(
      files.map(file =>
        vscode.workspace.openTextDocument(file).then(doc => {
          const text = doc.getText();
          return listenerRegex.test(text);
        })
      )
    ).then(results => results.some(result => result));
  });
}

module.exports = {
  findReferencesInWorkspace,
  findListenerInWorkspace 
};
