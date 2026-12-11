---
title: JavaScript in depth: scope, closures, this and prototypes
summary: The parts of JavaScript that interviewers love to probe, from hoisting and closures to this, prototypes, classes and equality, with the output-prediction questions you will actually be asked.
level: beginner
minutes: 14
---
Most frontend interviews open with a few lines of JavaScript and one question: "What does this print?" The code is short, but each snippet tests one idea about how the language works. After this article you will be able to explain scope and hoisting, closures, how `this` is decided, how prototypes and classes relate, and when `==` surprises people, and you will be able to predict the output of the classic puzzles instead of guessing.

## Scope: where a name is visible

A scope is the region of code where a variable can be used. JavaScript has three kinds you need to know:

- **Global scope**: names declared outside every function and block.
- **Function scope**: names declared inside a function, visible anywhere in that function.
- **Block scope**: names declared with `let` or `const` inside `{ }`, visible only inside that block.

The keyword decides which one applies. `var` ignores blocks and is scoped to the nearest function. `let` and `const` respect blocks.

```javascript
function demo() {
  if (true) {
    var a = 1;
    let b = 2;
  }
  console.log(a); // 1, var leaks out of the if block
  console.log(b); // ReferenceError: b is not defined
}
```

When code uses a name, the engine looks in the current scope, then the enclosing scope, and so on out to the global scope. This chain is fixed by where the code is *written*, not where it is called from. That rule is called **lexical scoping**, and it is the foundation for closures.

## Hoisting and the temporal dead zone

Before running a scope, the engine sets up every declaration in it. This is called **hoisting**. What a name holds before its line runs depends on how it was declared:

| Declaration | Hoisted? | Value before its line runs |
|---|---|---|
| `var x` | Yes | `undefined` |
| `let x`, `const x` | Yes | Not usable: reading it throws `ReferenceError` |
| `function f() {}` | Yes | The whole function |
| `const f = () => {}` | Like `const` | Not usable |
| `class C {}` | Like `let` | Not usable |

```javascript
console.log(x);      // undefined
var x = 5;

console.log(y);      // ReferenceError: Cannot access 'y' before initialization
let y = 5;

greet();             // "hi": function declarations are fully hoisted
function greet() { console.log("hi"); }
```

The stretch between the start of the scope and the `let` or `const` line is the **temporal dead zone** (TDZ). The name exists, which is why the error says "before initialization" rather than "not defined", but you cannot touch it yet.

> **Common mistake:** Saying "`let` is not hoisted". It is hoisted; it is just not initialised. The proof is that an inner `let` shadows an outer variable even on lines above the inner declaration, and those lines throw.

## Closures

A **closure** is a function together with the variables from the scope where it was created. The function keeps those variables alive even after the outer function has returned.

```javascript
function makeCounter() {
  let count = 0;
  return function () {
    count += 1;
    return count;
  };
}

const next = makeCounter();
next(); // 1
next(); // 2
const other = makeCounter();
other(); // 1, a separate count
```

`makeCounter` has finished, yet `count` survives because the returned function still refers to it. Each call to `makeCounter` creates a fresh `count`. Closures are how JavaScript gives you private state, and they power callbacks, event handlers, `debounce`, memoisation and React hooks.

### The loop puzzle

This is the single most asked closure question:

```javascript
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 0);
}
// prints 3, 3, 3
```

There is one `var i` for the whole function. The three callbacks all close over that same variable, and by the time they run the loop has finished and `i` is 3. Change `var` to `let` and it prints 0, 1, 2, because `let` in a `for` header creates a **new binding for every iteration**, so each callback captures its own `i`.

The pre-ES6 fix was an immediately invoked function that copied the value: `(function (j) { setTimeout(() => console.log(j), 0); })(i);`. Knowing both fixes shows you understand *why* it happens.

## How `this` is decided

`this` is not decided by where a function is written. For normal functions it is decided by **how the function is called**. Check these rules in order:

1. **Called with `new`**: `this` is the brand-new object.
2. **Called with `call`, `apply` or `bind`**: `this` is whatever you passed.
3. **Called as a method**, `obj.fn()`: `this` is `obj`.
4. **Plain call**, `fn()`: `this` is `undefined` in strict mode (modules and classes are always strict), or the global object in sloppy mode.

Arrow functions are the exception. They have no `this` of their own and use the `this` of the scope they were written in, like any other closed-over variable. `call`, `apply` and `bind` cannot change it.

```javascript
const user = {
  name: "Asha",
  hi() { return this.name; },
  hiArrow: () => this?.name,
  later() { setTimeout(() => console.log(this.name), 0); },
};

user.hi();          // "Asha" (method call)
const f = user.hi;
f();                // TypeError in strict mode: this is undefined
user.hiArrow();     // undefined: the arrow took this from the module scope
user.later();       // "Asha": the arrow inside uses later's this
f.call({ name: "Ravi" }); // "Ravi"
```

The `const f = user.hi` line is the classic "lost `this`" bug. It is what happens when you pass `obj.method` as a callback, for example to `setTimeout` or an event listener. Fix it with `obj.method.bind(obj)` or wrap it in an arrow: `() => obj.method()`.

## Prototypes: how objects share behaviour

Every object has a hidden link to another object, its **prototype**. When you read a property the object does not have, the engine follows that link and looks there, then follows the next link, until it finds the property or reaches `null`. This is the **prototype chain**.

```flow
title: Looking up dog.toString()
dog -> Dog.prototype: not an own property, follow the link
Dog.prototype -> Animal.prototype: not here either
Animal.prototype -> Object.prototype: found toString here, stop
note: The search stops at the first object that has the name.
Object.prototype -> null: only for a name found nowhere
note: If even Object.prototype lacks the name, the chain ends at null and the read gives undefined.
```

```javascript
const animal = { speak() { return `${this.name} makes a sound`; } };
const dog = Object.create(animal); // dog's prototype is animal
dog.name = "Bruno";
dog.speak();                         // "Bruno makes a sound"
Object.getPrototypeOf(dog) === animal; // true
dog.hasOwnProperty("speak");          // false, it is inherited
```

Notice that `this` inside `speak` is `dog`, not `animal`: the method was found on the prototype but *called* on `dog`, so rule 3 applies.

Functions have a `prototype` property. When you call a function with `new`, the new object's prototype is set to that function's `prototype`. That is how constructor functions shared methods before classes existed.

## Classes are prototypes with nicer syntax

```javascript
class Animal {
  #sound = "...";            // private field
  constructor(name) { this.name = name; }
  speak() { return `${this.name} says ${this.#sound}`; }
  static create(name) { return new Animal(name); }
}

class Dog extends Animal {
  constructor(name) {
    super(name);              // must run before using this
    this.tricks = [];
  }
  speak() { return super.speak() + " (woof)"; }
}

typeof Animal;                              // "function"
Object.getPrototypeOf(Dog.prototype) === Animal.prototype; // true
```

Under the hood `speak` lives on `Animal.prototype`, and `extends` links `Dog.prototype` to it. A few differences from old constructor functions matter in interviews: class bodies always run in strict mode, classes are in the TDZ until their line runs, calling a class without `new` throws, and `#private` fields are truly private (not just a naming convention).

## Equality: `==`, `===` and `Object.is`

`===` (strict equality) compares without converting types. `==` (loose equality) converts the operands first, using rules that surprise people. A short summary of the `==` rules:

- `null == undefined` is `true`, and neither is loosely equal to anything else (`null == 0` is `false`).
- If one side is a boolean, it becomes a number first (`true` becomes 1).
- A string compared with a number becomes a number.
- An object compared with a primitive is converted to a primitive (via `valueOf`, then `toString`).
- `NaN` is not equal to anything, including itself.

```javascript
0 == "";            // true  ("" becomes 0)
"1" == 1;           // true
[] == false;        // true  ([] -> "" -> 0, false -> 0)
[] == ![];          // true  (![] is false, then as above)
null == 0;          // false
NaN === NaN;        // false
Object.is(NaN, NaN); // true
Object.is(0, -0);    // false, though 0 === -0 is true
```

`Object.is` is the same as `===` except for those last two cases. Two objects are equal under any of the three only if they are the *same* object: `{} === {}` is `false`.

> **Tip:** In real code use `===` everywhere. The one common exception some teams allow is `x == null`, which checks for both `null` and `undefined` in one go.

## Output-prediction warm-ups

Interviewers often fire a few one-liners. Work each out before reading the answer.

```javascript
typeof null;          // "object" (a historical bug that can never be fixed)
typeof NaN;           // "number"
typeof function(){};  // "function"
"5" + 2;              // "52"  (+ with a string concatenates)
"5" - 2;              // 3     (- always converts to numbers)
[1, 2] + [3];         // "1,23" (arrays become strings)
0.1 + 0.2 === 0.3;    // false (floating point: 0.30000000000000004)
[10, 1, 2].sort();    // [1, 10, 2] (default sort compares strings)
```

One more that combines everything:

```javascript
var name = "global";
const obj = {
  name: "obj",
  regular() { return function () { return this?.name; }; },
  arrow() { return () => this.name; },
};
obj.regular()();  // in a module: undefined (plain call, strict mode)
obj.arrow()();    // "obj": the arrow keeps arrow()'s this
```

Talk through the rule you are applying as you answer. The interviewer cares more about the reasoning than the final value.

## Interview questions

**Q:** What is a closure? Give a practical use.

A closure is a function bundled with the variables of the scope it was created in, which stay alive as long as the function does. Practical uses include private state (a counter or a module with hidden variables), function factories, and utilities like `debounce` that remember a timer id between calls. React hooks also rely on closures, which is why stale values appear when a dependency array is wrong.

**Q:** Explain the difference between `var`, `let` and `const`.

`var` is function-scoped, can be redeclared, and is initialised to `undefined` when hoisted. `let` and `const` are block-scoped, cannot be redeclared in the same scope, and sit in the temporal dead zone until their declaration runs. `const` also forbids reassignment, though the object it points to can still be mutated.

**Q:** Why does a `for` loop with `var` and `setTimeout` print the same number three times?

There is one shared `var` binding for the whole function, and every callback closes over it. The callbacks run after the loop ends, when the value is the final one. Using `let` creates a fresh binding per iteration, so each callback sees its own value.

**Q:** How is the value of `this` decided?

For normal functions it depends on the call: `new` gives the new object, `call`/`apply`/`bind` give the passed value, a method call gives the object before the dot, and a plain call gives `undefined` in strict mode. Arrow functions have no own `this` and use the enclosing scope's. A method passed as a callback loses its object, which is why `bind` or an arrow wrapper is needed.

**Q:** What is the prototype chain, and how do classes relate to it?

Each object links to a prototype, and property reads walk that chain until the property is found or the chain ends at `null`. Classes are syntax over this mechanism: methods go on `Class.prototype`, and `extends` links the child's prototype to the parent's. `typeof` a class is `"function"`.

**Q:** When would `==` and `===` give different results?

Whenever the types differ and `==` converts them, for example `"1" == 1`, `0 == ""` or `null == undefined`, which are all `true` with `==` and `false` with `===`. Use `===` by default so the comparison means exactly what it says.

**Q:** What is the difference between `call`, `apply` and `bind`?

All three set `this`. `call` invokes the function immediately with arguments listed one by one, `apply` invokes it with arguments as an array, and `bind` returns a new function with `this` (and optionally some arguments) fixed, without calling it.

## Further reading

- [MDN: Closures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures)
- [MDN: this](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this)
- [MDN: Inheritance and the prototype chain](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Inheritance_and_the_prototype_chain)
- [MDN: Equality comparisons and sameness](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Equality_comparisons_and_sameness)
- [The Modern JavaScript Tutorial](https://javascript.info/)
