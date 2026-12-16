export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Profile {
  userId: number;
  bio: string;
}

const users: User[] = [
  { id: 1, name: "Ada", email: "ada@example.com" },
  { id: 2, name: "Linus", email: "linus@example.com" },
  { id: 3, name: "Grace", email: "grace@example.com" },
];

const profiles: Profile[] = [
  { userId: 1, bio: "First programmer" },
  { userId: 2, bio: "Kernel hacker" },
  { userId: 3, bio: "Compiler pioneer" },
];

const delay = () => new Promise((r) => setTimeout(r, 5));

export const usersRepo = {
  async list(): Promise<User[]> {
    await delay();
    return [...users];
  },
  async findById(id: number): Promise<User | undefined> {
    await delay();
    return users.find((u) => u.id === id);
  },
  async profileFor(userId: number): Promise<Profile | undefined> {
    await delay();
    return profiles.find((p) => p.userId === userId);
  },
  async profilesFor(userIds: number[]): Promise<Profile[]> {
    await delay();
    return profiles.filter((p) => userIds.includes(p.userId));
  },
};
