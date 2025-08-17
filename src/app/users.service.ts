import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from "@angular/core";
import { environment } from '@environment';
import { tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class UsersService {
  private http = inject(HttpClient);

  private readonly users = signal<any[]>([]);

  getUsers() {
    return this.users();
  }

  fetchUsers() {
    return this.http.get<any[]>(`${environment.apiUrl}users`)
      .pipe(
        tap(users => this.users.set(users))
      );
    // return this.users();
  }

  fetchUser(userId: string) {
    return this.http.get<any>(`${environment.apiUrl}users/${userId}`);
    // return this.users();
  }

  getUsersCount() {
    return this.users().length;
  }

  addUser(user: any) {
    return this.http.post<any>(`${environment.apiUrl}users`, {
      ...user
    });
  }

  generateUserId() {
    return (this.users().length + 1).toString();
  }

  editUser(userId: string, user: any) {
    return this.http.put<any>(`${environment.apiUrl}users/${userId}`, user).pipe(
      tap(() => {
        const users = this.users();
        const updatedUser = users.map((u) => {
          if (u.id === userId) {
            Object.assign(u, user);
          }
          return u;
        });
        this.users.update(() => updatedUser);
      })
    );
  }

  deleteUser(userId: string) {
    return this.http.delete<any>(`${environment.apiUrl}users/${userId}`).pipe(
      tap(() => {
        const users = this.users().filter(user => user.id !== userId);
        this.users.update(() => users);
      })
    );
  }

}
