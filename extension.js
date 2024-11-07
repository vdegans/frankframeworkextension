const vscode = require('vscode');
const path = require('path');

function activate(context) {
	context.subscriptions.push(
		vscode.languages.registerDefinitionProvider(
			{ language: 'xml', scheme: 'file' }, // Ensures it activates only in XML files
			new StringToXmlDefinitionProvider()
		)
	);
}

class StringToXmlDefinitionProvider {
	async provideDefinition(document, position, token) {
		// Get the word (string) under the cursor
		const wordRange = document.getWordRangeAtPosition(position);
		const word = document.getText(wordRange);

		if (!word) return null;

		// Search for the XML definition of the word in the workspace
		const location = await findXmlElementInWorkspace(word, "JavaListener");

		return location;
	}
}

// Helper function to locate an XML element by its `name` attribute across XML files
async function findXmlElementInWorkspace(elementName, tagName) {
	const files = await vscode.workspace.findFiles('**/*.xml');

	for (const file of files) {
		const document = await vscode.workspace.openTextDocument(file);
		const position = findXmlElementPosition(document, elementName, tagName);
		if (position) {
			console.log(`Found ${elementName} in file: ${file.fsPath}`);
			return new vscode.Location(file, position);
		}
	}
	return null;
}

// Finds the position of the XML element with a matching `name` attribute
function findXmlElementPosition(document, elementName, tagName) {
	const regex = new RegExp(`<${tagName}\\s+[^>]*name=["']${elementName}["'][^>]*>`, 'g');

	for (let line = 0; line < document.lineCount; line++) {
		const lineText = document.lineAt(line).text;
		const match = regex.exec(lineText);
		if (match) {
			return new vscode.Position(line, match.index);
		}
	}
	return null;
}

exports.activate = activate;
