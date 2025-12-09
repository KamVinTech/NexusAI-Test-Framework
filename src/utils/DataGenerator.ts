export class DataGenerator {
  static randomString(length: number = 10): string {
    return Math.random().toString(36).substring(2, length + 2);
  }

  static randomEmail(): string {
    return `test_${this.randomString(8)}@example.com`;
  }

  static randomNumber(min: number = 0, max: number = 1000): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  static randomPhone(): string {
    return `+1${this.randomNumber(1000000000, 9999999999)}`;
  }

  static randomDate(start: Date = new Date(2020, 0, 1), end: Date = new Date()): string {
    const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
    return date.toISOString().split('T')[0];
  }

  static randomName(): string {
    const firstNames = ['John', 'Jane', 'Alex', 'Sarah', 'Mike', 'Emma'];
    const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Davis'];
    return `${firstNames[this.randomNumber(0, firstNames.length - 1)]} ${lastNames[this.randomNumber(0, lastNames.length - 1)]}`;
  }

  static uuid(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}
