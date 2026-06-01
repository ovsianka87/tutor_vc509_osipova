// tasks.js — набор задач по Python для тьютора.
// Подключается обычным <script>, кладёт массив на window.TASKS.

window.TASKS = [
    {
        id: 'sum-two',
        title: 'Сумма двух чисел',
        difficulty: 'easy',
        description: 'Напишите функцию `sum_two(a, b)`, которая принимает два числа и возвращает их сумму.',
        examples: [
            { input: 'sum_two(2, 3)', output: '5' },
            { input: 'sum_two(-10, 4)', output: '-6' },
        ],
        tests: [
            { args: [[2, 3]], expected: 5 },
            { args: [[-10, 4]], expected: -6 },
            { args: [[0, 0]], expected: 0 },
            { args: [[1.5, 2.5]], expected: 4.0 },
        ],
        starterCode: 'def sum_two(a, b):\n    # ваш код\n    pass\n',
    },
    {
        id: 'is-even',
        title: 'Проверка чётности',
        difficulty: 'easy',
        description: 'Напишите функцию `is_even(n)`, которая возвращает `True`, если число `n` чётное, и `False` иначе. Считайте, что `n` — целое число.',
        examples: [
            { input: 'is_even(4)', output: 'True' },
            { input: 'is_even(7)', output: 'False' },
        ],
        tests: [
            { args: [[4]], expected: true },
            { args: [[7]], expected: false },
            { args: [[0]], expected: true },
            { args: [[-2]], expected: true },
        ],
        starterCode: 'def is_even(n):\n    # ваш код\n    pass\n',
    },
    {
        id: 'reverse-string',
        title: 'Разворот строки',
        difficulty: 'easy',
        description: 'Напишите функцию `reverse_str(s)`, которая возвращает строку `s` в обратном порядке. Без использования `[::-1]` — реализуйте циклом.',
        examples: [
            { input: 'reverse_str("hello")', output: '"olleh"' },
            { input: 'reverse_str("")', output: '""' },
        ],
        tests: [
            { args: [['hello']], expected: 'olleh' },
            { args: [['']], expected: '' },
            { args: [['a']], expected: 'a' },
            { args: [['ab']], expected: 'ba' },
        ],
        starterCode: 'def reverse_str(s):\n    # ваш код\n    pass\n',
    },
    {
        id: 'count-vowels',
        title: 'Подсчёт гласных',
        difficulty: 'easy',
        description: 'Напишите функцию `count_vowels(s)`, которая считает, сколько гласных букв (a, e, i, o, u — и в верхнем регистре тоже) содержится в строке `s`.',
        examples: [
            { input: 'count_vowels("Hello")', output: '2' },
            { input: 'count_vowels("xyz")', output: '0' },
        ],
        tests: [
            { args: [['Hello']], expected: 2 },
            { args: [['xyz']], expected: 0 },
            { args: [['AEIOU']], expected: 5 },
            { args: [['']], expected: 0 },
        ],
        starterCode: 'def count_vowels(s):\n    # ваш код\n    pass\n',
    },
    {
        id: 'fizzbuzz',
        title: 'FizzBuzz',
        difficulty: 'medium',
        description: 'Напишите функцию `fizzbuzz(n)`, которая возвращает список строк длины `n` (от 1 до n). Для чисел, кратных 3 — строка "Fizz", кратных 5 — "Buzz", кратных и 3, и 5 — "FizzBuzz". Для остальных — само число в виде строки.',
        examples: [
            { input: 'fizzbuzz(5)', output: '["1", "2", "Fizz", "4", "Buzz"]' },
            { input: 'fizzbuzz(15)[-1]', output: '"FizzBuzz"' },
        ],
        tests: [
            {
                args: [[5]],
                expected: ['1', '2', 'Fizz', '4', 'Buzz'],
            },
            {
                args: [[15]],
                expected: [
                    '1', '2', 'Fizz', '4', 'Buzz',
                    'Fizz', '7', '8', 'Fizz', 'Buzz',
                    '11', 'Fizz', '13', '14', 'FizzBuzz',
                ],
            },
            { args: [[1]], expected: ['1'] },
        ],
        starterCode: 'def fizzbuzz(n):\n    # ваш код\n    pass\n',
    },
    {
        id: 'is-palindrome',
        title: 'Палиндром',
        difficulty: 'medium',
        description: 'Напишите функцию `is_palindrome(s)`, которая проверяет, является ли строка `s` палиндромом (читается одинаково слева направо и справа налево). Игнорируйте регистр и все символы, кроме букв и цифр.',
        examples: [
            { input: 'is_palindrome("А роза упала на лапу Азора")', output: 'True' },
            { input: 'is_palindrome("hello")', output: 'False' },
        ],
        tests: [
            { args: [['А роза упала на лапу Азора']], expected: true },
            { args: [['hello']], expected: false },
            { args: [['A man, a plan, a canal: Panama']], expected: true },
            { args: [['']], expected: true },
            { args: [['12321']], expected: true },
        ],
        starterCode: 'def is_palindrome(s):\n    # ваш код\n    pass\n',
    },
    {
        id: 'two-sum',
        title: 'Two Sum',
        difficulty: 'medium',
        description: 'Напишите функцию `two_sum(nums, target)`, которая принимает список целых чисел `nums` и число `target`, и возвращает список из ДВУХ индексов элементов, сумма которых равна `target`. Гарантируется, что решение существует и единственно.',
        examples: [
            { input: 'two_sum([2, 7, 11, 15], 9)', output: '[0, 1]' },
            { input: 'two_sum([3, 2, 4], 6)', output: '[1, 2]' },
        ],
        tests: [
            { args: [[[2, 7, 11, 15], 9]], expected: [0, 1] },
            { args: [[[3, 2, 4], 6]], expected: [1, 2] },
            { args: [[[3, 3], 6]], expected: [0, 1] },
        ],
        starterCode: 'def two_sum(nums, target):\n    # ваш код\n    pass\n',
    },
    {
        id: 'flatten',
        title: 'Выравнивание списка',
        difficulty: 'hard',
        description: 'Напишите функцию `flatten(lst)`, которая принимает список, который может содержать вложенные списки (любой глубины вложенности), и возвращает "плоский" список из всех не-списочных элементов. Порядок элементов должен сохраняться.',
        examples: [
            { input: 'flatten([1, [2, 3, [4]], 5])', output: '[1, 2, 3, 4, 5]' },
            { input: 'flatten([])', output: '[]' },
        ],
        tests: [
            { args: [[[1, [2, 3, [4]], 5]]], expected: [1, 2, 3, 4, 5] },
            { args: [[[]]], expected: [] },
            { args: [[[1, 2, 3]]], expected: [1, 2, 3] },
            { args: [[[1, [2, [3, [4, [5]]]]]]], expected: [1, 2, 3, 4, 5] },
        ],
        starterCode: 'def flatten(lst):\n    # ваш код\n    pass\n',
    },
];
