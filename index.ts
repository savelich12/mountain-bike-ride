const name: string = "Даниил";

function greet(who: string): string {
  return `Привет, ${who}! Это код на TypeScript, запущенный через Bun.`;
}

console.log(greet(name));
console.log("Файл лежит здесь:", import.meta.dir);
