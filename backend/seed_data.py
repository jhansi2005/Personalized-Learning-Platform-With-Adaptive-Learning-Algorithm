"""
Seed the database with sample courses, topics, lessons, and quiz questions.
"""

from models import get_db, init_db

def seed():
    init_db()
    conn = get_db()
    c = conn.cursor()

    # Check if already seeded
    c.execute("SELECT COUNT(*) FROM courses")
    if c.fetchone()[0] > 0:
        print("Database already seeded.")
        conn.close()
        return

    # ============================
    # COURSES
    # ============================
    courses = [
        ("Python Programming", "Learn Python from basics to advanced with hands-on exercises", "logo-python", "#3776AB"),
        ("Mathematics", "Master mathematical concepts with adaptive difficulty", "calculator", "#E74C3C"),
        ("Data Science", "Explore data analysis, visualization and machine learning", "stats-chart", "#2ECC71"),
    ]
    c.executemany("INSERT INTO courses (title, description, icon, color) VALUES (?, ?, ?, ?)", courses)

    # ============================
    # TOPICS
    # ============================
    topics = [
        # Python (course_id=1)
        (1, "Variables & Data Types", "Learn about variables, strings, integers, floats, and booleans", 1),
        (1, "Control Flow", "If/else statements, loops, and conditional logic", 2),
        (1, "Functions", "Defining and calling functions, parameters, return values", 3),
        (1, "Lists & Dictionaries", "Working with Python collections", 4),
        (1, "File Handling", "Reading and writing files in Python", 5),
        # Mathematics (course_id=2)
        (2, "Algebra Basics", "Variables, equations, and algebraic expressions", 1),
        (2, "Linear Equations", "Solving linear equations and inequalities", 2),
        (2, "Quadratic Equations", "Factoring, quadratic formula, and graphing", 3),
        (2, "Probability", "Basic probability concepts and calculations", 4),
        (2, "Statistics", "Mean, median, mode, standard deviation", 5),
        # Data Science (course_id=3)
        (3, "Introduction to Data Science", "Overview of data science workflow", 1),
        (3, "Data Cleaning", "Handling missing values, outliers, and data quality", 2),
        (3, "Data Visualization", "Charts, graphs, and visual storytelling", 3),
        (3, "Machine Learning Basics", "Supervised vs unsupervised learning", 4),
        (3, "Model Evaluation", "Accuracy, precision, recall, and F1 score", 5),
    ]
    c.executemany("INSERT INTO topics (course_id, title, description, order_index) VALUES (?, ?, ?, ?)", topics)

    # ============================
    # LESSONS
    # ============================
    lessons = [
        # Variables & Data Types (topic_id=1)
        (1, "What are Variables?", "Variables are containers for storing data values. In Python, you create a variable simply by assigning a value:\n\nname = 'Alice'\nage = 25\nheight = 5.6\nis_student = True\n\nPython automatically determines the type based on the value assigned.", "text", 1, 5, 1),
        (1, "Numbers in Python", "Python supports integers (int), floating-point numbers (float), and complex numbers.\n\nx = 10        # int\ny = 3.14      # float\nz = 2 + 3j    # complex\n\nYou can perform arithmetic: +, -, *, /, //, %, **", "text", 1, 5, 2),
        (1, "Strings and String Methods", "Strings are sequences of characters enclosed in quotes.\n\ngreeting = 'Hello, World!'\nprint(greeting.upper())    # HELLO, WORLD!\nprint(greeting.lower())    # hello, world!\nprint(len(greeting))       # 13", "text", 2, 8, 3),

        # Control Flow (topic_id=2)
        (2, "If-Else Statements", "Control the flow of your program with conditions:\n\nage = 18\nif age >= 18:\n    print('Adult')\nelif age >= 13:\n    print('Teenager')\nelse:\n    print('Child')\n\nComparison operators: ==, !=, <, >, <=, >=", "text", 1, 6, 1),
        (2, "For Loops", "Iterate over sequences with for loops:\n\nfruits = ['apple', 'banana', 'cherry']\nfor fruit in fruits:\n    print(fruit)\n\nUse range() for number sequences:\nfor i in range(5):\n    print(i)  # 0, 1, 2, 3, 4", "text", 1, 7, 2),
        (2, "While Loops", "Repeat while a condition is true:\n\ncount = 0\nwhile count < 5:\n    print(count)\n    count += 1\n\nUse break to exit, continue to skip iterations.", "text", 2, 6, 3),

        # Functions (topic_id=3)
        (3, "Defining Functions", "Functions encapsulate reusable code:\n\ndef greet(name):\n    return f'Hello, {name}!'\n\nresult = greet('Alice')\nprint(result)  # Hello, Alice!", "text", 1, 7, 1),
        (3, "Function Parameters", "Functions can accept various parameter types:\n\ndef add(a, b=0):          # default parameter\n    return a + b\n\ndef show(*args):           # variable args\n    for arg in args:\n        print(arg)\n\ndef info(**kwargs):        # keyword args\n    for key, val in kwargs.items():\n        print(f'{key}: {val}')", "text", 2, 8, 2),

        # Algebra Basics (topic_id=6)
        (6, "Introduction to Algebra", "Algebra uses letters (variables) to represent unknown numbers.\n\nExpression: 3x + 5\nEquation: 3x + 5 = 20\n\nTo solve: isolate the variable.\n3x = 15\nx = 5", "text", 1, 8, 1),
        (6, "Simplifying Expressions", "Combine like terms and apply distributive property:\n\n2x + 3x = 5x\n3(x + 4) = 3x + 12\n\nOrder of operations: PEMDAS\nParentheses, Exponents, Multiplication/Division, Addition/Subtraction", "text", 1, 7, 2),

        # Linear Equations (topic_id=7)
        (7, "Solving Linear Equations", "A linear equation has the form ax + b = c\n\nExample: 2x + 3 = 11\nStep 1: 2x = 8\nStep 2: x = 4\n\nAlways check: 2(4) + 3 = 11 ✓", "text", 1, 8, 1),

        # Intro to Data Science (topic_id=11)
        (11, "What is Data Science?", "Data Science combines statistics, programming, and domain expertise to extract insights from data.\n\nKey steps:\n1. Collect data\n2. Clean & prepare\n3. Explore & visualize\n4. Model & analyze\n5. Communicate results", "text", 1, 6, 1),

        # Data Visualization (topic_id=13)
        (13, "Charts and Graphs", "Common chart types:\n• Bar charts — compare categories\n• Line charts — show trends over time\n• Pie charts — show proportions\n• Scatter plots — show relationships\n• Histograms — show distributions\n\nChoose the right chart based on your data and question.", "text", 1, 7, 1),
    ]
    c.executemany(
        "INSERT INTO lessons (topic_id, title, content, lesson_type, difficulty, duration_minutes, order_index) VALUES (?, ?, ?, ?, ?, ?, ?)",
        lessons
    )

    # ============================
    # QUIZ QUESTIONS
    # ============================
    questions = [
        # Variables & Data Types (topic_id=1)
        (1, "What is the output of: type(3.14)?", "<class 'int'>", "<class 'float'>", "<class 'str'>", "<class 'bool'>", "B", 1, 0.8, 0.25),
        (1, "Which is a valid variable name in Python?", "2name", "my-var", "_count", "class", "C", 1, 0.9, 0.25),
        (1, "What does x = '5' + '3' result in?", "8", "53", "'53'", "Error", "C", 2, 1.0, 0.25),
        (1, "Which data type is True?", "str", "int", "bool", "float", "C", 1, 0.7, 0.25),
        (1, "What is the result of 10 // 3?", "3.33", "3", "4", "3.0", "B", 2, 1.1, 0.25),
        (1, "Which function converts '42' to integer?", "str(42)", "int('42')", "float('42')", "bool('42')", "B", 1, 0.8, 0.25),
        (1, "What is type([1,2,3])?", "tuple", "list", "dict", "set", "B", 2, 1.0, 0.25),
        (1, "Which operator is used for exponentiation?", "^", "**", "//", "%%", "B", 2, 1.2, 0.25),
        (1, "What does len('hello') return?", "4", "5", "6", "Error", "B", 1, 0.7, 0.25),

        # Control Flow (topic_id=2)
        (2, "What keyword starts a conditional block?", "for", "while", "if", "def", "C", 1, 0.9, 0.25),
        (2, "How many times does 'for i in range(3)' loop?", "2", "3", "4", "1", "B", 1, 0.8, 0.25),
        (2, "What does 'break' do in a loop?", "Skips iteration", "Exits loop", "Restarts loop", "Nothing", "B", 1, 1.0, 0.25),
        (2, "What is the output of: print(5 > 3 and 2 < 1)?", "True", "False", "Error", "None", "B", 2, 1.1, 0.25),
        (2, "Which loop checks condition before executing?", "for", "while", "do-while", "foreach", "B", 1, 0.8, 0.25),
        (2, "What does 'continue' do?", "Exits loop", "Skips to next iteration", "Pauses loop", "Restarts", "B", 2, 1.0, 0.25),
        (2, "What is 'elif' short for?", "else if", "elif only", "else elif", "end if", "A", 1, 0.7, 0.25),
        (2, "What is output of: not True?", "True", "False", "None", "Error", "B", 2, 1.2, 0.25),

        # Functions (topic_id=3)
        (3, "Which keyword defines a function?", "func", "function", "def", "define", "C", 1, 0.9, 0.25),
        (3, "What does return do?", "Prints value", "Sends value back", "Stops program", "Loops", "B", 1, 0.8, 0.25),
        (3, "What is a default parameter?", "Required param", "Param with pre-set value", "Global variable", "Constant", "B", 2, 1.0, 0.25),
        (3, "What does *args allow?", "Keyword arguments", "Variable positional args", "Default values", "No arguments", "B", 2, 1.2, 0.25),
        (3, "What is output of: def f(): pass; print(f())?", "0", "None", "Error", "''", "B", 2, 1.1, 0.25),
        (3, "Can functions call other functions?", "Yes", "No", "Only in classes", "Only with import", "A", 1, 0.7, 0.25),
        (3, "What is a lambda function?", "Named function", "Anonymous function", "Class method", "Loop function", "B", 3, 1.3, 0.25),

        # Lists & Dictionaries (topic_id=4)
        (4, "How to create an empty list?", "list()", "[]", "Both A and B", "{}", "C", 1, 0.8, 0.25),
        (4, "What does .append() do?", "Removes item", "Adds to end", "Sorts list", "Reverses", "B", 1, 0.9, 0.25),
        (4, "How to access dict value?", "dict.key", "dict[key]", "dict(key)", "dict->key", "B", 1, 0.8, 0.25),
        (4, "What is list slicing?", "Deleting items", "Extracting portion", "Sorting", "Copying", "B", 2, 1.1, 0.25),

        # Algebra Basics (topic_id=6)
        (6, "Solve: 2x + 4 = 10", "x = 2", "x = 3", "x = 4", "x = 5", "B", 1, 0.9, 0.25),
        (6, "Simplify: 3x + 2x", "6x", "5x", "5x²", "x⁵", "B", 1, 0.8, 0.25),
        (6, "What is 3(x + 2)?", "3x + 2", "3x + 6", "3x + 5", "x + 6", "B", 1, 0.9, 0.25),
        (6, "Solve: x/4 = 3", "x = 7", "x = 12", "x = 0.75", "x = 1", "B", 2, 1.0, 0.25),
        (6, "What is a coefficient?", "Variable", "Number before variable", "Exponent", "Constant", "B", 1, 0.7, 0.25),
        (6, "Simplify: 5(2x - 3) + x", "11x - 15", "10x - 3", "11x + 15", "10x - 15", "A", 2, 1.2, 0.25),
        (6, "If x = -2, what is 3x + 7?", "1", "13", "-1", "4", "A", 2, 1.0, 0.25),

        # Linear Equations (topic_id=7)
        (7, "Solve: 3x - 6 = 9", "x = 3", "x = 5", "x = 1", "x = 15", "B", 1, 0.9, 0.25),
        (7, "What is the slope in y = 2x + 3?", "3", "2", "5", "1", "B", 1, 0.8, 0.25),
        (7, "Two lines are parallel if they have same...", "y-intercept", "x-intercept", "slope", "equation", "C", 2, 1.1, 0.25),
        (7, "Solve: 4x + 2 = 2x + 10", "x = 2", "x = 4", "x = 6", "x = 3", "B", 2, 1.0, 0.25),

        # Probability (topic_id=9)
        (9, "A coin is tossed. P(heads) = ?", "0.25", "0.5", "1", "0", "B", 1, 0.8, 0.25),
        (9, "P(event) ranges from...", "-1 to 1", "0 to 1", "0 to 100", "1 to 10", "B", 1, 0.9, 0.25),
        (9, "If P(rain) = 0.3, P(no rain) = ?", "0.3", "0.7", "1.3", "0", "B", 1, 0.8, 0.25),

        # Data Science intro (topic_id=11)
        (11, "What is Data Science?", "Web development", "Extracting insights from data", "Game design", "Networking", "B", 1, 0.8, 0.25),
        (11, "First step in data science workflow?", "Model building", "Data collection", "Visualization", "Deployment", "B", 1, 0.9, 0.25),
        (11, "Which is NOT a data science tool?", "Python", "R", "Photoshop", "Pandas", "C", 1, 0.7, 0.25),

        # Data Visualization (topic_id=13)
        (13, "Best chart for trend over time?", "Pie chart", "Bar chart", "Line chart", "Scatter plot", "C", 1, 0.9, 0.25),
        (13, "Best chart for proportions?", "Line chart", "Pie chart", "Histogram", "Scatter plot", "B", 1, 0.8, 0.25),
        (13, "What does a scatter plot show?", "Proportions", "Trends", "Relationships", "Categories", "C", 2, 1.0, 0.25),
    ]
    c.executemany(
        "INSERT INTO quiz_questions (topic_id, question, option_a, option_b, option_c, option_d, correct_answer, difficulty, discrimination, guessing) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        questions
    )

    conn.commit()
    conn.close()
    print("Database seeded successfully with courses, topics, lessons, and quiz questions!")

if __name__ == '__main__':
    seed()
