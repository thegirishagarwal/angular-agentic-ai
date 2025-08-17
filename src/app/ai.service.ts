
/*!
 * @license
 * Copyright Google LLC All Rights Reserved.
 *
 * Use of this source code is governed by an MIT-style license that can be
 * found in the LICENSE file at https://angular.dev/license
 */
import { Injectable, Inject, inject } from "@angular/core";
import { FirebaseApp } from "@angular/fire/app";
import { UsersService } from './users.service';
import {
  getAI,
  getGenerativeModel,
  GenerativeModel,
  ChatSession,
  FunctionDeclarationsTool,
  ObjectSchemaInterface,
  Schema
} from "@angular/fire/ai";
import { lastValueFrom } from 'rxjs';

@Injectable({
  providedIn: "root",
})
export class AiService {
  private readonly model: GenerativeModel;
  private readonly users: UsersService = inject(UsersService);
  private readonly chat: ChatSession;

  constructor(@Inject("FIREBASE_APP") private firebaseApp: FirebaseApp) {
    const productsToolSet: FunctionDeclarationsTool = {
      functionDeclarations: [
        {
          name: "getNumberOfUsers",
          description:
            "Get a count of the number of users available in the system.",
        },
        {
          name: "getUsers",
          description:
            "Get an array of the users with their details.",
        },
        {
          name: "addUser",
          description: "Add a user to the system.",
          parameters: Schema.object({
            properties: {
              user: Schema.object({
                description: "The user object to add.",
                properties: {
                  name: Schema.string({
                    description: "The name of the user.",
                  }),
                  email: Schema.string({
                    description: "The email address of the user.",
                  }),
                  role: Schema.enumString({
                    description: "The role of the user in the system.",
                    enum: ["admin", "user", "guest"],
                  }),
                },
                required: ["name", "email", "role"],
              }),
            },
          }) as ObjectSchemaInterface,
        },
        {
          name: "editUser",
          description: "Edit a user in the system.",
          parameters: Schema.object({
            properties: {
              user: Schema.object({
                description: "The user object to edit.",
                properties: {
                  id: Schema.string({
                    description: "The ID of the user.",
                  }),
                  name: Schema.string({
                    description: "The name of the user."
                  }),
                  email: Schema.string({
                    description: "The email address of the user."
                  }),
                  role: Schema.enumString({
                    description: "The role of the user in the system.",
                    enum: ["admin", "user", "guest"]
                  }),
                },
                required: ["id", "name", "email", "role"],
              }),
            },
          }) as ObjectSchemaInterface,
        },
        {
          name: "deleteUser",
          description: "Delete a user from the system.",
          parameters: Schema.object({
            properties: {
              user: Schema.object({
                description: "The user object to delete.",
                properties: {
                  id: Schema.string({
                    description: "The ID of the user.",
                  }),
                },
                required: ["id"],
              }),
            },
          }) as ObjectSchemaInterface,
        },
        {
          name: "getUser",
          description: "Get a user from the system.",
          parameters: Schema.object({
            properties: {
              user: Schema.object({
                description: "The user object to get.",
                properties: {
                  id: Schema.string({
                    description: "The ID of the user.",
                  }),
                },
                required: ["id"],
              }),
            },
          }) as ObjectSchemaInterface,
        },
      ],
    };

    // Initialize the Vertex AI service
    const vertexAI = getAI(this.firebaseApp);
    const systemInstruction =
      "Welcome to Angular AI. You are a superstar agent for this ecommerce store. you will assist users by answering questions about the users and event being able to add user, edit user and delete user.";

    // Initialize the generative model with a model that supports your use case
    this.model = getGenerativeModel(vertexAI, {
      model: "gemini-2.0-flash",
      systemInstruction: systemInstruction,
      tools: [productsToolSet],
    });

    this.chat = this.model.startChat();
  }

  async ask(prompt: string) {
    let result = await this.chat.sendMessage(prompt);

    const functionCalls = result.response.functionCalls();

    if (functionCalls && functionCalls.length > 0) {
      for (const functionCall of functionCalls) {
        switch (functionCall.name) {
          case "getNumberOfUsers": {
            const functionResult = this.users.getUsersCount();
            result = await this.chat.sendMessage([
              {
                functionResponse: {
                  name: functionCall.name,
                  response: { numberOfItems: functionResult },
                },
              },
            ]);
            break;
          }
          case "getUsers": {
            const functionResult = await lastValueFrom(this.users.fetchUsers());
            result = await this.chat.sendMessage([
              {
                functionResponse: {
                  name: functionCall.name,
                  response: { users: functionResult },
                },
              },
            ]);
            break;
          }
          case "getUser": {
            const args = functionCall.args as { user: any };
            const functionResult = await lastValueFrom(this.users.fetchUser(args.user.id));
            result = await this.chat.sendMessage([
              {
                functionResponse: {
                  name: functionCall.name,
                  response: { user: functionResult },
                },
              },
            ]);
            break;
          }
          case "addUser": {
            console.log(functionCall.args);

            const args = functionCall.args as { user: any };

            const functionResult = await lastValueFrom(this.users.addUser(args.user));
            await lastValueFrom(this.users.fetchUsers());

            result = await this.chat.sendMessage([
              {
                functionResponse: {
                  name: functionCall.name,
                  response: { numberOfUsersAdded: functionResult },
                },
              }
            ]);
            break;
          }
          case "editUser": {
            console.log(functionCall.args);

            const args = functionCall.args as { user: any };

            const functionResult = await lastValueFrom(this.users.editUser(args.user.id, args.user));

            result = await this.chat.sendMessage([
              {
                functionResponse: {
                  name: functionCall.name,
                  response: { numberOfUsersAdded: functionResult },
                },
              }
            ]);
            break;
          }
          case "deleteUser": {
            console.log(functionCall.args);

            const args = functionCall.args as { user: any };

            const functionResult = lastValueFrom(this.users.deleteUser(args.user.id));

            result = await this.chat.sendMessage([
              {
                functionResponse: {
                  name: functionCall.name,
                  response: { numberOfUsersAdded: functionResult },
                },
              }
            ]);
            break;
          }
        }
      }
    }

    return result.response.text();
  }

}
