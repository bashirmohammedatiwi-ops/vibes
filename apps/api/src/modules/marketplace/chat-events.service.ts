import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { maskMessageForBroadcast } from '../../common/utils/contact-privacy';

@Injectable()
export class ChatEventsService {
  private readonly bus = new Subject<{ conversationId: string; payload: unknown }>();

  emit(conversationId: string, payload: unknown) {
    // رقم صاحب المكان/الفريق لا يُبث للزبون عبر المحادثة
    this.bus.next({ conversationId, payload: maskMessageForBroadcast(payload) });
  }

  stream(conversationId: string): Observable<unknown> {
    return this.bus.pipe(
      filter((event) => event.conversationId === conversationId),
      map((event) => event.payload),
    );
  }
}
