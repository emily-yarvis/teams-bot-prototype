# Prototype Solution: Microsoft Teams AI Collaboration Agent

## Overview

This prototype explores an AI agent chatbot for Microsoft Teams that can read and retain conversation context, search prior messages, summarize discussions, identify action items, and eventually incorporate documents and other collaboration artifacts into a shared knowledge base.

The goal is to create a practical assistant that lives where team communication already happens. Instead of requiring users to manually copy context into a separate AI tool, the bot can observe Teams conversations, store relevant content, and answer questions using that accumulated context.

## Problem

Important team knowledge is often scattered across Teams chats, meetings, channels, files, and informal decisions. As conversations grow, it becomes difficult to organize and manage information, or answer questions such as:

- What did we decide last week?
- Who owns the next steps?
- Where did someone mention a customer requirement?
- What risks were raised before launch?
- Which documents or messages are relevant to this project?

Traditional search is keyword-based and often loses context. A useful AI assistant needs access to the conversation history, metadata, documents, and task context that surround a team’s work.

## Proposed Solution

The proposed solution is a Microsoft Teams AI agent that participates in chats and channels, stores conversation history in a database, and uses an AI model to answer user questions over that stored context.

The prototype currently supports:

- Responding to users in Microsoft Teams.
- Listening to and storing messages in local SQLite storage.
- Summarizing recent or time-scoped conversations.
- Extracting action items and owners from team discussions.
- Searching stored conversation history for relevant messages.
- Running locally through Microsoft 365 Agents Toolkit and dev tunnels.
- Calling Azure OpenAI for language understanding and response generation.

In a production version, the same pattern can be extended to store and search documents, meeting transcripts, files, and structured business data.

## Architecture

The prototype uses the following flow:

```text
Microsoft Teams
-> Teams / Bot Framework cloud services
-> Dev tunnel or hosted HTTPS endpoint
-> Node.js Teams bot
-> Local or cloud database
-> Azure OpenAI
```

### Teams App and Bot Registration

The Teams app manifest defines the bot identity, supported scopes, app name, valid domains, and permissions. Microsoft 365 Agents Toolkit provisions:

- Teams app registration
- Microsoft Entra app registration
- Bot Framework registration
- Teams channel configuration

For local development, the bot endpoint is registered as:

```text
https://<dev-tunnel-host>/api/messages
```

The dev tunnel forwards this public HTTPS endpoint to the local bot process on port `3978`.

### Bot Runtime

The bot is implemented in TypeScript using Microsoft Teams SDK packages:

- `@microsoft/teams.apps`
- `@microsoft/teams.ai`
- `@microsoft/teams.openai`
- `@microsoft/teams.api`

Incoming Teams messages are handled in `src/index.ts`. The bot creates a message context, decides whether to respond, calls the manager agent, stores the message and response, and sends the final answer back to Teams.

### Memory and Storage

For local development, the prototype stores conversation history in SQLite:

```text
src/storage/conversations.db
```

Each message record includes:

- conversation id
- sender name
- role, such as user or model
- message content
- activity id
- timestamp
- serialized message blob

This gives the agent a local memory layer it can query when a user asks for summaries, action items, or search results.

The current implementation uses a simple SQL-backed message store. A production version could replace or extend this with Azure SQL, Cosmos DB, vector search, Microsoft Graph connectors, or a retrieval pipeline over Teams files and SharePoint documents.

### AI Manager and Capabilities

The agent uses a manager-and-capabilities pattern.

The manager prompt decides which capability should handle the user’s request. Current capabilities include:

- Summarizer
- Action Items
- Search

Each capability has its own prompt and logic. For example, the Search capability queries stored messages by conversation id, keywords, participants, and time range. The Summarizer capability retrieves messages over a time window and asks the model to produce a concise summary.

This structure makes the prototype extensible. New capabilities can be added without rewriting the entire bot.

## Current Prototype Behavior

The bot can answer questions such as:

```text
summarize messages from the last hour
find action items from today
search for Contoso
what did Jordan say about CSV export?
```

The agent stores messages it sees after it is installed and running. For testing, fake messages can also be seeded directly into the SQLite database to simulate a team conversation.

## Local Development Setup

The prototype is run locally using:

```bash
atk provision --env local
atk deploy --env local
atk preview --env local
```

The important local environment values are:

```env
BOT_DOMAIN=<dev-tunnel-host>.devtunnels.ms
BOT_ENDPOINT=https://<dev-tunnel-host>.devtunnels.ms
AZURE_OPENAI_ENDPOINT=https://<azure-openai-resource>.openai.azure.com/
AZURE_OPENAI_DEPLOYMENT_NAME=<deployment-name>
SECRET_AZURE_OPENAI_API_KEY=<resource-api-key>
```

The Azure OpenAI endpoint, deployment name, and key must all belong to the same Azure OpenAI resource. If these values do not match, Azure returns errors such as `DeploymentNotFound` or `401 PermissionDenied`.

## Testing Strategy

The prototype supports two kinds of testing.

### Live Teams Testing

The bot can be installed into a Teams tenant and tested in a personal chat, group chat, or channel. In a personal chat, users can message the bot directly. In group chats and channels, the bot responds when mentioned.

This validates:

- Teams app installation
- Bot Framework routing
- dev tunnel connectivity
- message handling
- Azure OpenAI responses

### Seeded Database Testing

For faster iteration, test messages can be inserted directly into SQLite using a seed script. This simulates prior conversation history without manually typing many Teams messages.

This validates:

- database search
- summarization over stored messages
- action item extraction
- time-range filtering
- capability routing

Seeded messages do not appear visually in Teams. They exist only in the bot’s local memory.

## What the Prototype Proves

This prototype demonstrates that a Teams-native AI agent can:

- Receive messages through Teams and Bot Framework.
- Store conversation history in a queryable database.
- Use an LLM to route user intent to specialized capabilities.
- Retrieve relevant stored messages.
- Generate summaries, action items, and search responses.
- Run locally with a realistic Teams integration path.

It also proves the core architectural pattern for a larger knowledge assistant: ingest collaboration data, store it in an application-controlled memory layer, retrieve relevant context, and use an AI model to generate useful responses.

## Limitations

The current prototype has several limitations:

- The database is local SQLite by default.
- Search is keyword-based, not semantic vector search.
- Seeded test messages do not appear in Teams.
- The bot only knows messages it receives or messages manually inserted into its database.
- Document ingestion is not implemented yet.
- Permissions, governance, retention, and compliance controls need production design.
- A production deployment would need stable hosting instead of a local dev tunnel.

## Future Enhancements

The next version could add:

- Azure-hosted deployment with App Service or Container Apps.
- Azure SQL or Cosmos DB for shared persistent storage.
- Semantic search using embeddings and vector indexes.
- Microsoft Graph integration for Teams messages, SharePoint files, OneDrive files, and meeting transcripts.
- Document ingestion and chunking.
- Per-user permission trimming so the bot only answers from content the requesting user can access.
- Admin controls for retention and data deletion.
- Better observability, logging, and error handling.
- Additional capabilities such as decision logs, risk tracking, meeting preparation, and project status reporting.

## Conclusion

This prototype shows a feasible path toward an AI collaboration agent for Microsoft Teams. The bot can live inside Teams, capture conversation context, store that context in a database, and use Azure OpenAI to answer questions over team knowledge.

The current implementation is intentionally small, but the architecture is extensible. By replacing local storage with cloud storage and adding document ingestion through Microsoft Graph, this prototype can evolve into a broader organizational knowledge assistant that understands chats, decisions, action items, and documents in one place.
