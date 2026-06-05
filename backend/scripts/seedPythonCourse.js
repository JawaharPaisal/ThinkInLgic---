const mongoose = require('mongoose');
require('dotenv').config();

const Organization = require('../models/Organization');
const Course = require('../models/Course');
const Topic = require('../models/Topic');
const Assessment = require('../models/Assessment');
const CodingProblem = require('../models/CodingProblem');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/thinkinlogic';

const ORG = {
  organizationId: 'ORG_PY',
  name: 'ThinkInLogic Python Org',
  description: 'Python practice org',
  status: 'active'
};

const COURSE = {
  courseId: 'PYTHON',
  courseName: 'Python Programming',
  description: 'Python foundations and practice.',
  status: 'active'
};

const TOPICS = [
  { topicId: 'PY_BASIC', topicName: 'Basic Python', order: 1 },
  { topicId: 'PY_CONTROL', topicName: 'Control Structures', order: 2 },
  { topicId: 'PY_COLLECTIONS', topicName: 'Collection Frameworks', order: 3 },
  { topicId: 'PY_FUNCTIONS', topicName: 'Functions and Modules', order: 4 },
  { topicId: 'PY_FILES', topicName: 'File Handling', order: 5 },
  { topicId: 'PY_CLASSES', topicName: 'Classes and Objects', order: 6 }
];

const mcq = (id, topicId, questionText, options, correctIndex) => ({
  questionId: id,
  questionText,
  options,
  correctAnswer: correctIndex,
  topicId,
  points: 1
});

const MCQ_QUESTIONS = [
  // Basic Python (1-10)
  mcq('PYTHON_MCQ_01_Q1', 'PY_BASIC', 'Which function is used to display output in Python?', ['echo()', 'print()', 'display()', 'output()'], 1),
  mcq('PYTHON_MCQ_01_Q2', 'PY_BASIC', 'Which data type is used to store text?', ['int', 'float', 'str', 'bool'], 2),
  mcq('PYTHON_MCQ_01_Q3', 'PY_BASIC', 'What is the correct way to take input from user?', ['scan()', 'input()', 'get()', 'read()'], 1),
  mcq('PYTHON_MCQ_01_Q4', 'PY_BASIC', 'Which symbol is used for comments in Python?', ['//', '/* */', '#', '--'], 2),
  mcq('PYTHON_MCQ_01_Q5', 'PY_BASIC', 'What is the type of 10.5?', ['int', 'float', 'str', 'complex'], 1),
  mcq('PYTHON_MCQ_01_Q6', 'PY_BASIC', 'Which operator is used for exponentiation?', ['^', '**', '//', '%%'], 1),
  mcq('PYTHON_MCQ_01_Q7', 'PY_BASIC', 'What will type(True) return?', ['int', 'bool', 'str', 'float'], 1),
  mcq('PYTHON_MCQ_01_Q8', 'PY_BASIC', 'Which keyword is used to define a variable?', ['var', 'let', 'No keyword needed', 'define'], 2),
  mcq('PYTHON_MCQ_01_Q9', 'PY_BASIC', 'What is the output of 5//2?', ['2.5', '2', '3', '2.0'], 1),
  mcq('PYTHON_MCQ_01_Q10', 'PY_BASIC', 'Which function converts string to integer?', ['str()', 'float()', 'int()', 'bool()'], 2),

  // Control Structures (11-20)
  mcq('PYTHON_MCQ_01_Q11', 'PY_CONTROL', 'Which keyword is used for decision making?', ['for', 'while', 'if', 'switch'], 2),
  mcq('PYTHON_MCQ_01_Q12', 'PY_CONTROL', 'Which loop runs at least once?', ['for', 'while', 'do-while', 'None in Python'], 3),
  mcq('PYTHON_MCQ_01_Q13', 'PY_CONTROL', 'What does break do?', ['Skips iteration', 'Ends loop', 'Restarts loop', 'Pauses loop'], 1),
  mcq('PYTHON_MCQ_01_Q14', 'PY_CONTROL', 'What does continue do?', ['Stops program', 'Skips current iteration', 'Ends loop', 'Exits function'], 1),
  mcq('PYTHON_MCQ_01_Q15', 'PY_CONTROL', 'Which loop is best when number of iterations is known?', ['while', 'for', 'if', 'switch'], 1),
  mcq('PYTHON_MCQ_01_Q16', 'PY_CONTROL', 'Which keyword is used for multiple conditions?', ['elif', 'else if', 'otherwise', 'when'], 0),
  mcq('PYTHON_MCQ_01_Q17', 'PY_CONTROL', 'What is indentation used for in Python?', ['Decoration', 'Code grouping', 'Speed', 'Styling'], 1),
  mcq('PYTHON_MCQ_01_Q18', 'PY_CONTROL', 'Which statement does nothing?', ['pass', 'skip', 'break', 'null'], 0),
  mcq('PYTHON_MCQ_01_Q19', 'PY_CONTROL', 'What is range(3)?', ['1,2,3', '0,1,2', '0,1,2,3', '1,2'], 1),
  mcq('PYTHON_MCQ_01_Q20', 'PY_CONTROL', 'Which keyword handles exceptions?', ['catch', 'try', 'except', 'error'], 1),

  // Collection Frameworks (21-30)
  mcq('PYTHON_MCQ_01_Q21', 'PY_COLLECTIONS', 'Which collection is ordered and mutable?', ['tuple', 'list', 'set', 'dict'], 1),
  mcq('PYTHON_MCQ_01_Q22', 'PY_COLLECTIONS', 'Which collection does not allow duplicates?', ['list', 'tuple', 'set', 'dict'], 2),
  mcq('PYTHON_MCQ_01_Q23', 'PY_COLLECTIONS', 'Which symbol defines dictionary?', ['[]', '()', '{}', '<>'], 2),
  mcq('PYTHON_MCQ_01_Q24', 'PY_COLLECTIONS', 'Which method adds element to list?', ['add()', 'insert()', 'append()', 'push()'], 2),
  mcq('PYTHON_MCQ_01_Q25', 'PY_COLLECTIONS', 'Which collection is immutable?', ['list', 'tuple', 'set', 'dict'], 1),
  mcq('PYTHON_MCQ_01_Q26', 'PY_COLLECTIONS', 'Which method removes last element of list?', ['pop()', 'delete()', 'remove()', 'discard()'], 0),
  mcq('PYTHON_MCQ_01_Q27', 'PY_COLLECTIONS', 'Which method gets dictionary value safely?', ['value()', 'get()', 'fetch()', 'read()'], 1),
  mcq('PYTHON_MCQ_01_Q28', 'PY_COLLECTIONS', 'What is list comprehension used for?', ['Looping shortcut', 'Exception handling', 'File reading', 'OOP'], 0),
  mcq('PYTHON_MCQ_01_Q29', 'PY_COLLECTIONS', 'Which collection stores key-value pairs?', ['list', 'tuple', 'set', 'dict'], 3),
  mcq('PYTHON_MCQ_01_Q30', 'PY_COLLECTIONS', 'Which function gives length of collection?', ['size()', 'length()', 'len()', 'count()'], 2),

  // Functions and Modules (31-40)
  mcq('PYTHON_MCQ_01_Q31', 'PY_FUNCTIONS', 'Which keyword defines a function?', ['func', 'define', 'def', 'function'], 2),
  mcq('PYTHON_MCQ_01_Q32', 'PY_FUNCTIONS', 'Which statement returns value from function?', ['output', 'return', 'break', 'yield'], 1),
  mcq('PYTHON_MCQ_01_Q33', 'PY_FUNCTIONS', 'What is recursion?', ['Looping', 'Function calling itself', 'Exception', 'Module'], 1),
  mcq('PYTHON_MCQ_01_Q34', 'PY_FUNCTIONS', 'Which keyword imports module?', ['include', 'import', 'using', 'require'], 1),
  mcq('PYTHON_MCQ_01_Q35', 'PY_FUNCTIONS', 'What is lambda used for?', ['Class', 'Short function', 'Loop', 'File'], 1),
  mcq('PYTHON_MCQ_01_Q36', 'PY_FUNCTIONS', 'What is __name__ variable?', ['Function name', 'Module indicator', 'Class name', 'Variable'], 1),
  mcq('PYTHON_MCQ_01_Q37', 'PY_FUNCTIONS', 'Which argument type has default value?', ['Positional', 'Default', 'Variable', 'Required'], 1),
  mcq('PYTHON_MCQ_01_Q38', 'PY_FUNCTIONS', 'Which module is used for math operations?', ['math', 'random', 'os', 'sys'], 0),
  mcq('PYTHON_MCQ_01_Q39', 'PY_FUNCTIONS', 'Which symbol indicates keyword arguments?', ['*', '**', '#', '&'], 1),
  mcq('PYTHON_MCQ_01_Q40', 'PY_FUNCTIONS', 'Which function generates random number?', ['math.random()', 'random()', 'randint()', 'os.random()'], 2),

  // File Handling (41-50)
  mcq('PYTHON_MCQ_01_Q41', 'PY_FILES', 'Which function opens file?', ['open()', 'file()', 'read()', 'start()'], 0),
  mcq('PYTHON_MCQ_01_Q42', 'PY_FILES', 'Which mode is for reading?', ['r', 'w', 'a', 'x'], 0),
  mcq('PYTHON_MCQ_01_Q43', 'PY_FILES', 'Which mode is for writing?', ['r', 'w', 'a', 't'], 1),
  mcq('PYTHON_MCQ_01_Q44', 'PY_FILES', 'Which mode appends data?', ['r', 'w', 'a', 'x'], 2),
  mcq('PYTHON_MCQ_01_Q45', 'PY_FILES', 'Which method reads entire file?', ['read()', 'readline()', 'write()', 'append()'], 0),
  mcq('PYTHON_MCQ_01_Q46', 'PY_FILES', 'Which method reads one line?', ['read()', 'readall()', 'readline()', 'fetch()'], 2),
  mcq('PYTHON_MCQ_01_Q47', 'PY_FILES', 'Which method writes to file?', ['write()', 'read()', 'append()', 'save()'], 0),
  mcq('PYTHON_MCQ_01_Q48', 'PY_FILES', 'Which statement ensures file closes automatically?', ['try', 'with', 'close', 'auto'], 1),
  mcq('PYTHON_MCQ_01_Q49', 'PY_FILES', 'Which function closes file?', ['stop()', 'end()', 'close()', 'exit()'], 2),
  mcq('PYTHON_MCQ_01_Q50', 'PY_FILES', 'Which module handles CSV files?', ['os', 'sys', 'csv', 'file'], 2),

  // Classes and Objects (51-60)
  mcq('PYTHON_MCQ_01_Q51', 'PY_CLASSES', 'Which keyword defines class?', ['object', 'define', 'class', 'struct'], 2),
  mcq('PYTHON_MCQ_01_Q52', 'PY_CLASSES', 'Which method initializes object?', ['init()', '__init__', 'constructor()', 'start()'], 1),
  mcq('PYTHON_MCQ_01_Q53', 'PY_CLASSES', 'What is self in class?', ['Keyword', 'Instance reference', 'Loop', 'Module'], 1),
  mcq('PYTHON_MCQ_01_Q54', 'PY_CLASSES', 'Which concept allows code reuse?', ['Polymorphism', 'Encapsulation', 'Inheritance', 'Abstraction'], 2),
  mcq('PYTHON_MCQ_01_Q55', 'PY_CLASSES', 'Which symbol indicates private variable?', ['_var', '__var', 'var__', '#var'], 1),
  mcq('PYTHON_MCQ_01_Q56', 'PY_CLASSES', 'What is encapsulation?', ['Hiding data', 'Looping', 'File handling', 'Importing'], 0),
  mcq('PYTHON_MCQ_01_Q57', 'PY_CLASSES', 'Which method overrides parent method?', ['super()', 'override', 'replace', 'extend'], 0),
  mcq('PYTHON_MCQ_01_Q58', 'PY_CLASSES', 'Which function checks object type?', ['isinstance()', 'typecheck()', 'check()', 'typeof()'], 0),
  mcq('PYTHON_MCQ_01_Q59', 'PY_CLASSES', 'Which keyword creates object?', ['create', 'new', 'ClassName()', 'object()'], 2),
  mcq('PYTHON_MCQ_01_Q60', 'PY_CLASSES', 'What is polymorphism?', ['Multiple forms', 'Looping', 'Variable', 'File read'], 0)
];

const createProblem = (problemId, topicId, title, description, difficulty, testCases) => ({
  problemId,
  courseId: 'PYTHON',
  topicId,
  title,
  description,
  difficulty,
  language: 'Python',
  testCases
});

const CODING_PROBLEMS = [
  // Basic Python (1-6)
  createProblem(
    'PY_BASIC_E_01',
    'PY_BASIC',
    "Print 'Hello, ThinkInLogic!'",
    "Write a program to print 'Hello, ThinkInLogic!'.",
    'easy',
    [
      { input: '<empty>', output: 'Hello, ThinkInLogic!', isHidden: false, points: 1 },
      { input: '<empty>', output: 'Hello, ThinkInLogic!', isHidden: true, points: 1 },
      { input: '   ', output: 'Hello, ThinkInLogic!', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_BASIC_E_02',
    'PY_BASIC',
    'Square of a number',
    'Take an integer input and print its square.',
    'easy',
    [
      { input: '4', output: '16', isHidden: false, points: 1 },
      { input: '0', output: '0', isHidden: true, points: 1 },
      { input: '-3', output: '9', isHidden: true, points: 1 },
      { input: '1000', output: '1000000', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_BASIC_M_01',
    'PY_BASIC',
    'Sum, difference and product',
    'Take two numbers as input and print their sum, difference and product.',
    'medium',
    [
      { input: '3 2', output: '5 1 6', isHidden: false, points: 1 },
      { input: '-5 2', output: '-3 -7 -10', isHidden: true, points: 1 },
      { input: '0 7', output: '7 -7 0', isHidden: true, points: 1 },
      { input: '100000 200000', output: '300000 -100000 20000000000', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_BASIC_M_02',
    'PY_BASIC',
    'Integer part of float',
    'Take a float input and print its integer part.',
    'medium',
    [
      { input: '5.7', output: '5', isHidden: false, points: 1 },
      { input: '-3.9', output: '-3', isHidden: true, points: 1 },
      { input: '0.0', output: '0', isHidden: true, points: 1 },
      { input: '10.1', output: '10', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_BASIC_H_01',
    'PY_BASIC',
    'Positive, negative or zero',
    'Take a number and print whether it is positive, negative or zero.',
    'hard',
    [
      { input: '5', output: 'Positive', isHidden: false, points: 1 },
      { input: '-2', output: 'Negative', isHidden: true, points: 1 },
      { input: '0', output: 'Zero', isHidden: true, points: 1 },
      { input: '100', output: 'Positive', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_BASIC_H_02',
    'PY_BASIC',
    'Swap without temp',
    'Swap two numbers without using third variable.',
    'hard',
    [
      { input: '3 5', output: '5 3', isHidden: false, points: 1 },
      { input: '-2 -7', output: '-7 -2', isHidden: true, points: 1 },
      { input: '9 9', output: '9 9', isHidden: true, points: 1 },
      { input: '100000 1', output: '1 100000', isHidden: true, points: 1 }
    ]
  ),

  // Control Structures (7-12)
  createProblem(
    'PY_CONTROL_E_01',
    'PY_CONTROL',
    'Print 1 to N',
    'Print numbers from 1 to N using loop.',
    'easy',
    [
      { input: '5', output: '1 2 3 4 5', isHidden: false, points: 1 },
      { input: '1', output: '1', isHidden: true, points: 1 },
      { input: '0', output: '<empty>', isHidden: true, points: 1 },
      { input: '10', output: '1 2 3 4 5 6 7 8 9 10', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CONTROL_E_02',
    'PY_CONTROL',
    'Sum of first N numbers',
    'Print sum of first N natural numbers.',
    'easy',
    [
      { input: '4', output: '10', isHidden: false, points: 1 },
      { input: '1', output: '1', isHidden: true, points: 1 },
      { input: '10', output: '55', isHidden: true, points: 1 },
      { input: '0', output: '0', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CONTROL_M_01',
    'PY_CONTROL',
    'Even or odd',
    'Check if a number is even or odd.',
    'medium',
    [
      { input: '4', output: 'Even', isHidden: false, points: 1 },
      { input: '7', output: 'Odd', isHidden: true, points: 1 },
      { input: '0', output: 'Even', isHidden: true, points: 1 },
      { input: '-3', output: 'Odd', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CONTROL_M_02',
    'PY_CONTROL',
    'Multiplication table',
    'Print multiplication table of a number up to 10.',
    'medium',
    [
      { input: '3', output: '3 6 9 12 15 18 21 24 27 30', isHidden: false, points: 1 },
      { input: '1', output: '1 2 3 4 5 6 7 8 9 10', isHidden: true, points: 1 },
      { input: '0', output: '0 0 0 0 0 0 0 0 0 0', isHidden: true, points: 1 },
      { input: '5', output: '5 10 15 20 25 30 35 40 45 50', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CONTROL_H_01',
    'PY_CONTROL',
    'Prime check',
    'Check if a number is prime.',
    'hard',
    [
      { input: '7', output: 'Prime', isHidden: false, points: 1 },
      { input: '1', output: 'Not Prime', isHidden: true, points: 1 },
      { input: '10', output: 'Not Prime', isHidden: true, points: 1 },
      { input: '13', output: 'Prime', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CONTROL_H_02',
    'PY_CONTROL',
    'Fibonacci series',
    'Print Fibonacci series up to N terms.',
    'hard',
    [
      { input: '5', output: '0 1 1 2 3', isHidden: false, points: 1 },
      { input: '1', output: '0', isHidden: true, points: 1 },
      { input: '2', output: '0 1', isHidden: true, points: 1 },
      { input: '10', output: '0 1 1 2 3 5 8 13 21 34', isHidden: true, points: 1 }
    ]
  ),

  // Collection Frameworks (13-18)
  createProblem(
    'PY_COLLECTIONS_E_01',
    'PY_COLLECTIONS',
    'Sum of list',
    'Take list of numbers and print their sum.',
    'easy',
    [
      { input: '1 2 3', output: '6', isHidden: false, points: 1 },
      { input: '<empty>', output: '0', isHidden: true, points: 1 },
      { input: '-1 2 -3', output: '-2', isHidden: true, points: 1 },
      { input: '1 2 3 4 5', output: '15', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_COLLECTIONS_E_02',
    'PY_COLLECTIONS',
    'Length of string',
    'Find length of given string.',
    'easy',
    [
      { input: 'Python', output: '6', isHidden: false, points: 1 },
      { input: '<empty>', output: '0', isHidden: true, points: 1 },
      { input: 'A', output: '1', isHidden: true, points: 1 },
      { input: 'Hello World', output: '11', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_COLLECTIONS_M_01',
    'PY_COLLECTIONS',
    'Remove duplicates',
    'Remove duplicates from list (preserve order).',
    'medium',
    [
      { input: '1 2 2 3', output: '1 2 3', isHidden: false, points: 1 },
      { input: '1 1 1', output: '1', isHidden: true, points: 1 },
      { input: '1 2 3', output: '1 2 3', isHidden: true, points: 1 },
      { input: '5 4 5 4 3', output: '5 4 3', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_COLLECTIONS_M_02',
    'PY_COLLECTIONS',
    'Frequency of elements',
    'Count frequency of each element in list.',
    'medium',
    [
      { input: '1 2 2 3', output: '{1:1,2:2,3:1}', isHidden: false, points: 1 },
      { input: '2 2 2', output: '{2:3}', isHidden: true, points: 1 },
      { input: '<empty>', output: '{}', isHidden: true, points: 1 },
      { input: '1 2 3 4', output: '{1:1,2:1,3:1,4:1}', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_COLLECTIONS_H_01',
    'PY_COLLECTIONS',
    'Second largest element',
    'Find second largest element in list (distinct).',
    'hard',
    [
      { input: '1 5 3 4', output: '4', isHidden: false, points: 1 },
      { input: '1 5 5 4', output: '4', isHidden: true, points: 1 },
      { input: '-1 -5 -3', output: '-3', isHidden: true, points: 1 },
      { input: '1 2 3 4', output: '3', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_COLLECTIONS_H_02',
    'PY_COLLECTIONS',
    'Merge dictionaries',
    'Merge two dictionaries.',
    'hard',
    [
      { input: '{a:1} {b:2}', output: '{a:1,b:2}', isHidden: false, points: 1 },
      { input: '{a:1} {a:2}', output: '{a:2}', isHidden: true, points: 1 },
      { input: '{} {b:2}', output: '{b:2}', isHidden: true, points: 1 },
      { input: '{a:1,b:2} {c:3}', output: '{a:1,b:2,c:3}', isHidden: true, points: 1 }
    ]
  ),

  // Functions and Modules (19-24)
  createProblem(
    'PY_FUNCTIONS_E_01',
    'PY_FUNCTIONS',
    'Function square',
    'Write a function to return square of number.',
    'easy',
    [
      { input: '4', output: '16', isHidden: false, points: 1 },
      { input: '0', output: '0', isHidden: true, points: 1 },
      { input: '-3', output: '9', isHidden: true, points: 1 },
      { input: '12', output: '144', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FUNCTIONS_E_02',
    'PY_FUNCTIONS',
    'Palindrome check',
    'Write a function to check palindrome string.',
    'easy',
    [
      { input: 'madam', output: 'True', isHidden: false, points: 1 },
      { input: 'python', output: 'False', isHidden: true, points: 1 },
      { input: 'a', output: 'True', isHidden: true, points: 1 },
      { input: 'Madam', output: 'False', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FUNCTIONS_M_01',
    'PY_FUNCTIONS',
    'Factorial (recursive)',
    'Write recursive function to find factorial.',
    'medium',
    [
      { input: '5', output: '120', isHidden: false, points: 1 },
      { input: '0', output: '1', isHidden: true, points: 1 },
      { input: '1', output: '1', isHidden: true, points: 1 },
      { input: '6', output: '720', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FUNCTIONS_M_02',
    'PY_FUNCTIONS',
    'Module math sqrt',
    'Create module and import math to calculate square root.',
    'medium',
    [
      { input: '16', output: '4.0', isHidden: false, points: 1 },
      { input: '1', output: '1.0', isHidden: true, points: 1 },
      { input: '25', output: '5.0', isHidden: true, points: 1 },
      { input: '0', output: '0.0', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FUNCTIONS_H_01',
    'PY_FUNCTIONS',
    'Sort tuples by second value',
    'Write function using lambda to sort list of tuples by second value.',
    'hard',
    [
      { input: '[(1,3),(2,1)]', output: '[(2,1),(1,3)]', isHidden: false, points: 1 },
      { input: '[(1,1),(2,2)]', output: '[(1,1),(2,2)]', isHidden: true, points: 1 },
      { input: '[(3,3),(2,2)]', output: '[(2,2),(3,3)]', isHidden: true, points: 1 },
      { input: '[(1,2),(2,2)]', output: '[(1,2),(2,2)]', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FUNCTIONS_H_02',
    'PY_FUNCTIONS',
    'Count vowels',
    'Write function that returns number of vowels in string.',
    'hard',
    [
      { input: 'hello', output: '2', isHidden: false, points: 1 },
      { input: 'rhythm', output: '0', isHidden: true, points: 1 },
      { input: 'AEIOU', output: '5', isHidden: true, points: 1 },
      { input: '<empty>', output: '0', isHidden: true, points: 1 }
    ]
  ),

  // File Handling (25-30)
  createProblem(
    'PY_FILES_E_01',
    'PY_FILES',
    'Read file content',
    'Write program to read a file and print content.',
    'easy',
    [
      { input: 'file.txt', output: 'File content', isHidden: false, points: 1 },
      { input: 'empty.txt', output: '<empty>', isHidden: true, points: 1 },
      { input: 'large.txt', output: 'Large content', isHidden: true, points: 1 },
      { input: 'missing.txt', output: 'File not found', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FILES_E_02',
    'PY_FILES',
    "Write 'Hello' into a file",
    "Write program to write 'Hello' into a file.",
    'easy',
    [
      { input: 'file.txt', output: 'Hello written', isHidden: false, points: 1 },
      { input: 'file.txt', output: 'Hello written', isHidden: true, points: 1 },
      { input: 'file.txt append', output: 'Hello written', isHidden: true, points: 1 },
      { input: 'readonly.txt', output: 'Permission error', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FILES_M_01',
    'PY_FILES',
    'Count lines in file',
    'Count number of lines in file.',
    'medium',
    [
      { input: 'file.txt', output: '3', isHidden: false, points: 1 },
      { input: 'empty.txt', output: '0', isHidden: true, points: 1 },
      { input: 'single.txt', output: '1', isHidden: true, points: 1 },
      { input: 'large.txt', output: '100', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FILES_M_02',
    'PY_FILES',
    'Count words in file',
    'Count number of words in file.',
    'medium',
    [
      { input: 'file.txt', output: '10', isHidden: false, points: 1 },
      { input: 'empty.txt', output: '0', isHidden: true, points: 1 },
      { input: 'special.txt', output: '5', isHidden: true, points: 1 },
      { input: 'spaces.txt', output: '7', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FILES_H_01',
    'PY_FILES',
    'Copy file content',
    'Copy content from one file to another.',
    'hard',
    [
      { input: 'a.txt b.txt', output: 'Copied', isHidden: false, points: 1 },
      { input: 'empty.txt out.txt', output: 'Copied', isHidden: true, points: 1 },
      { input: 'large.txt out.txt', output: 'Copied', isHidden: true, points: 1 },
      { input: 'existing.txt out.txt', output: 'Copied', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_FILES_H_02',
    'PY_FILES',
    'Read CSV file',
    'Read CSV file and print rows.',
    'hard',
    [
      { input: 'data.csv', output: 'Rows printed', isHidden: false, points: 1 },
      { input: 'empty.csv', output: 'Rows printed', isHidden: true, points: 1 },
      { input: 'missing.csv', output: 'Rows printed', isHidden: true, points: 1 },
      { input: 'large.csv', output: 'Rows printed', isHidden: true, points: 1 }
    ]
  ),

  // Classes and Objects (31-36)
  createProblem(
    'PY_CLASSES_E_01',
    'PY_CLASSES',
    'Person class',
    'Create a class Person with name attribute and print it.',
    'easy',
    [
      { input: 'John', output: 'John', isHidden: false, points: 1 },
      { input: 'Alice', output: 'Alice', isHidden: true, points: 1 },
      { input: '<empty>', output: '<empty>', isHidden: true, points: 1 },
      { input: '@User', output: '@User', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CLASSES_E_02',
    'PY_CLASSES',
    'Calculator add',
    'Create class Calculator with add method.',
    'easy',
    [
      { input: '3 2', output: '5', isHidden: false, points: 1 },
      { input: '-3 2', output: '-1', isHidden: true, points: 1 },
      { input: '0 0', output: '0', isHidden: true, points: 1 },
      { input: '1000 2000', output: '3000', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CLASSES_M_01',
    'PY_CLASSES',
    'Rectangle area',
    'Create class Rectangle to calculate area.',
    'medium',
    [
      { input: '4 5', output: '20', isHidden: false, points: 1 },
      { input: '0 5', output: '0', isHidden: true, points: 1 },
      { input: '10 20', output: '200', isHidden: true, points: 1 },
      { input: '2.5 4', output: '10.0', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CLASSES_M_02',
    'PY_CLASSES',
    'Inheritance demo',
    'Demonstrate inheritance with Animal and Dog classes.',
    'medium',
    [
      { input: 'Dog', output: 'Bark', isHidden: false, points: 1 },
      { input: 'Animal', output: 'Sound', isHidden: true, points: 1 },
      { input: 'Dog2', output: 'Bark', isHidden: true, points: 1 },
      { input: 'Override', output: 'Bark', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CLASSES_H_01',
    'PY_CLASSES',
    'BankAccount class',
    'Create class BankAccount with deposit and withdraw methods.',
    'hard',
    [
      { input: 'Deposit 100 Withdraw 50', output: 'Balance: 50', isHidden: false, points: 1 },
      { input: 'Deposit 100 Withdraw 200', output: 'Balance: 100', isHidden: true, points: 1 },
      { input: 'Deposit 0 Withdraw 0', output: 'Balance: 0', isHidden: true, points: 1 },
      { input: 'Deposit 200 Withdraw 50 Withdraw 50', output: 'Balance: 100', isHidden: true, points: 1 }
    ]
  ),
  createProblem(
    'PY_CLASSES_H_02',
    'PY_CLASSES',
    'Student class',
    'Create class Student with constructor and display method.',
    'hard',
    [
      { input: 'Name Age', output: 'Displayed', isHidden: false, points: 1 },
      { input: 'Alice 20', output: 'Displayed', isHidden: true, points: 1 },
      { input: 'Bob 18', output: 'Displayed', isHidden: true, points: 1 },
      { input: 'Large 100', output: 'Displayed', isHidden: true, points: 1 }
    ]
  )
];

const upsertOrganization = async () => {
  const existing = await Organization.findOne({ organizationId: ORG.organizationId });
  if (existing) {
    existing.name = ORG.name;
    existing.description = ORG.description;
    existing.status = ORG.status;
    await existing.save();
    return existing;
  }
  return Organization.create(ORG);
};

const upsertCourse = async (topicIds) => {
  const existing = await Course.findOne({ courseId: COURSE.courseId });
  if (existing) {
    existing.courseName = COURSE.courseName;
    existing.description = COURSE.description;
    existing.topics = topicIds;
    existing.organizationId = ORG.organizationId;
    existing.status = COURSE.status;
    await existing.save();
    return existing;
  }
  return Course.create({
    ...COURSE,
    topics: topicIds,
    organizationId: ORG.organizationId,
    difficultyLevels: ['easy', 'medium', 'hard']
  });
};

const upsertTopic = async (topic) => {
  const existing = await Topic.findOne({ topicId: topic.topicId });
  if (existing) {
    existing.topicName = topic.topicName;
    existing.courseId = COURSE.courseId;
    existing.order = topic.order;
    existing.mandatory = true;
    existing.isActive = true;
    existing.updatedAt = new Date();
    await existing.save();
    return existing;
  }
  return Topic.create({
    topicId: topic.topicId,
    topicName: topic.topicName,
    courseId: COURSE.courseId,
    order: topic.order,
    mandatory: true,
    isActive: true,
    levels: { easy: { problemCount: 2 }, medium: { problemCount: 2 }, hard: { problemCount: 2 } }
  });
};

const upsertAssessment = async () => {
  const existing = await Assessment.findOne({ assessmentId: 'PYTHON_MCQ_01' });
  if (existing) {
    existing.courseId = COURSE.courseId;
    existing.type = 'MCQ';
    existing.name = 'Python Adaptive Learning MCQ Assessment';
    existing.description = 'Single assessment with topic-wise MCQs for Python.';
    existing.topicsCovered = TOPICS.map((t) => t.topicId);
    existing.questions = MCQ_QUESTIONS;
    existing.questionsPerTopic = 10;
    existing.randomizeQuestions = true;
    existing.shuffleOptions = true;
    existing.maxAttempts = 2;
    existing.durationMinutes = 60;
    existing.updatedAt = new Date();
    await existing.save();
    return existing;
  }
  return Assessment.create({
    assessmentId: 'PYTHON_MCQ_01',
    courseId: COURSE.courseId,
    type: 'MCQ',
    name: 'Python Adaptive Learning MCQ Assessment',
    description: 'Single assessment with topic-wise MCQs for Python.',
    topicsCovered: TOPICS.map((t) => t.topicId),
    questions: MCQ_QUESTIONS,
    questionsPerTopic: 10,
    randomizeQuestions: true,
    shuffleOptions: true,
    maxAttempts: 2,
    durationMinutes: 60,
    isActive: true
  });
};

const upsertProblem = async (problem) => {
  const existing = await CodingProblem.findOne({ problemId: problem.problemId });
  if (existing) {
    Object.assign(existing, problem, { updatedAt: new Date(), isActive: true });
    await existing.save();
    return existing;
  }
  return CodingProblem.create({ ...problem, isActive: true });
};

const upsertUser = async ({ email, name, password }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    existing.name = name;
    existing.organizationId = ORG.organizationId;
    existing.college = 'PSG Tech';
    existing.department = 'MCA';
    existing.year = 1;
    existing.enrolledCourses = [COURSE.courseId];
    existing.mustChangePassword = true;
    existing.status = 'active';
    if (password) {
      existing.passwordHash = password;
      existing.authProvider = 'local';
    }
    await existing.save();
    return existing;
  }
  return User.create({
    email,
    name,
    passwordHash: password,
    authProvider: 'local',
    role: 'student',
    organizationId: ORG.organizationId,
    college: 'PSG Tech',
    department: 'MCA',
    year: 1,
    enrolledCourses: [COURSE.courseId],
    mustChangePassword: true,
    status: 'active'
  });
};

const run = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });

    await upsertOrganization();
    const topicIds = TOPICS.map((topic) => topic.topicId);
    await upsertCourse(topicIds);

    const topicDocs = new Map();
    for (const topic of TOPICS) {
      const saved = await upsertTopic(topic);
      topicDocs.set(topic.topicId, saved);
    }

    const assessment = await upsertAssessment();

    const topicProblemMap = new Map();
    for (const problem of CODING_PROBLEMS) {
      const created = await upsertProblem(problem);
      if (!topicProblemMap.has(problem.topicId)) {
        topicProblemMap.set(problem.topicId, []);
      }
      topicProblemMap.get(problem.topicId).push(created._id);
    }

    for (const topic of TOPICS) {
      const saved = topicDocs.get(topic.topicId);
      saved.assessmentId = assessment._id;
      saved.codingProblemIds = topicProblemMap.get(topic.topicId) || [];
      saved.updatedAt = new Date();
      await saved.save();
    }

    await upsertUser({
      email: 'jawahar@gmail.com',
      name: 'Jawahar',
      password: 'jawahar'
    });
    await upsertUser({
      email: 'paisal@gmail.com',
      name: 'Paisal',
      password: 'paisal'
    });
    await upsertUser({
      email: 'srividhya@gmail.com',
      name: 'Srividhya',
      password: 'srividhya'
    });
    await upsertUser({
      email: 'praveen@gmail.com',
      name: 'Praveen',
      password: 'praveen'
    });
    await upsertUser({
      email: 'surya@gmail.com',
      name: 'Surya',
      password: 'surya'
    });

    console.log('Seed complete: Python course, MCQ assessment, coding problems, org, users.');
    console.log(
      'Student logins (PYTHON course, ORG_PY): jawahar@gmail.com / jawahar, paisal@gmail.com / paisal,'
    );
    console.log(
      '  srividhya@gmail.com / srividhya, praveen@gmail.com / praveen, surya@gmail.com / surya'
    );
    console.log('All seeded students must change password on first login.');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

run();
