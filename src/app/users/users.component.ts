import { ChangeDetectionStrategy, Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { UsersService } from '../users.service';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UsersComponent {

  private _users = inject(UsersService)

  searchUser = signal<string>('');

  private users = signal<any[]>([]);
  // Use computed signal for filtering
  protected filteredUsers = computed(() => {
    // Get the search value and filter users
    const query = this.searchUser().toLowerCase(); // For case-insensitive search
    return this.users().filter(user =>
      user.name?.toLowerCase().includes(query)
    );
  });

  private loadUserEffect = effect(() => {
    this.loadUsers();
  });

  constructor() {
    this._users.fetchUsers().subscribe(users => {
      // this.users.set(users);
    });
  }

  private loadUsers() {
    // this._users.getUsers().subscribe(users => {
    //   this.users.set(users);
    // });
    this.users.set([...this._users.getUsers()]);
  }

  protected onDeleteUser(userId: string) {
    this._users.deleteUser(userId)?.subscribe(() => {
      this.loadUsers();
    });
  }
}
