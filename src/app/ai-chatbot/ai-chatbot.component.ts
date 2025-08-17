import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AiService } from '../ai.service';

@Component({
  selector: 'app-ai-chatbot',
  templateUrl: './ai-chatbot.component.html',
  styleUrl: './ai-chatbot.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule]
})
export class AiChatbotComponent {
  private ai = inject(AiService); // Assuming AiService is injected correctly
  readonly messageHistory = signal<any[]>([]);

  isToggleMessageBox = signal<boolean>(false);
  private readonly chatHistoryContainer = viewChild<ElementRef>("chatHistoryContainer");

  private readonly scrollEffect = effect(() => {
    if (this.messageHistory().length > 0) {
      const container = this.chatHistoryContainer();

      if (container) {
        container.nativeElement.scrollTop = container.nativeElement.scrollHeight + 300;
      }
    }
  });

  async submitMessage(msg: HTMLTextAreaElement) {
    const question = msg.value;

    if (!question) return;

    msg.value = "";

    this.messageHistory.update((history) => [
      ...history,
      { sender: "user", text: question },
    ]);

    const response = await this.ai.ask(question);
    this.messageHistory.update((history) => [
        ...history,
        { sender: "agent", text: response },
    ]);
  }
}
