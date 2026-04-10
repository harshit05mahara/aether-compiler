import re
import random
import hashlib

# ==========================================
# STAGE 1: INSTRUCTION SET ARCHITECTURE (ISA)
# ==========================================
STANDARD_ISA = {
    "PUSH":  "01",  # Push number to stack
    "STORE": "02",  # Save stack top to variable
    "LOAD":  "03",  # Load variable to stack
    "ADD":   "04",  # Addition
    "SUB":   "05",  # Subtraction
    "MUL":   "06",  # Multiplication
    "DIV":   "07",  # Division
    "PRINT": "08",  # Print top of stack
    "HALT":  "FF"   # End program
}

# Operator precedence for Order of Operations (BODMAS)
PRECEDENCE = {'+': 1, '-': 1, '*': 2, '/': 2}

def get_address(var_name):
    """Converts a variable name like 'a' into a static Hex memory address"""
    return hashlib.md5(var_name.encode()).hexdigest()[:2].upper()

# ==========================================
# STAGE 2: THE PARSER (Shunting-Yard Algorithm)
# ==========================================
def infix_to_rpn(tokens):
    """
    Converts standard math (10 + 5 * 2) into Stack Logic (10 5 2 * +)
    This proves you understand how CPUs actually evaluate math!
    """
    output = []
    operators = []
    
    for token in tokens:
        if token.isdigit() or re.match(r'^[a-zA-Z_]\w*$', token):
            output.append(token) # Numbers and Variables go straight to output
        elif token == '(':
            operators.append(token)
        elif token == ')':
            while operators and operators[-1] != '(':
                output.append(operators.pop())
            if operators: operators.pop() # Remove '('
        elif token in PRECEDENCE:
            while (operators and operators[-1] != '(' and
                   PRECEDENCE.get(operators[-1], 0) >= PRECEDENCE[token]):
                output.append(operators.pop())
            operators.append(token)
            
    while operators:
        output.append(operators.pop())
        
    return output

def compile_expression(expr_tokens):
    """Converts the Stack Logic into actual Hex Bytecode"""
    bytecode = []
    rpn_tokens = infix_to_rpn(expr_tokens)
    
    for token in rpn_tokens:
        if token.isdigit():
            bytecode.append(STANDARD_ISA["PUSH"])
            bytecode.append(f"{int(token):02X}") # Convert number to Hex (0-255)
        elif re.match(r'^[a-zA-Z_]\w*$', token):
            bytecode.append(STANDARD_ISA["LOAD"])
            bytecode.append(get_address(token))
        elif token == '+': bytecode.append(STANDARD_ISA["ADD"])
        elif token == '-': bytecode.append(STANDARD_ISA["SUB"])
        elif token == '*': bytecode.append(STANDARD_ISA["MUL"])
        elif token == '/': bytecode.append(STANDARD_ISA["DIV"])
        
    return bytecode

def generate_standard_bytecode(source_code):
    """Reads the Aether code line by line and generates instructions"""
    bytecode = []
    
    # Clean and split the code by semicolons to process line by line
    statements = [s.strip() for s in source_code.split(';') if s.strip()]
    
    for statement in statements:
        # Tokenize the line (separate words, numbers, and symbols)
        tokens = re.findall(r'[a-zA-Z_]\w*|\d+|[=+\-*/()]', statement)
        
        if not tokens: continue
        
        if tokens[0] == "let":
            var_name = tokens[1]
            # Skip 'let', 'a', '=' and compile the math equation
            expr_tokens = tokens[3:] 
            bytecode.extend(compile_expression(expr_tokens))
            bytecode.append(STANDARD_ISA["STORE"])
            bytecode.append(get_address(var_name))
            
        elif tokens[0] == "print":
            expr_tokens = tokens[1:]
            bytecode.extend(compile_expression(expr_tokens))
            bytecode.append(STANDARD_ISA["PRINT"])

    bytecode.append(STANDARD_ISA["HALT"])
    return bytecode

# ==========================================
# STAGE 3: POLYMORPHIC ENGINE
# ==========================================
def mutate_bytecode(standard_bytecode):
    pool = [f"{x:02X}" for x in range(16, 250)]
    random.shuffle(pool)
    
    mutation_key = {}
    key_log = "--- [ POLYMORPHIC OPCODES ] ---\n"
    
    for i, (op_name, std_hex) in enumerate(STANDARD_ISA.items()):
        mutated_hex = pool[i]
        mutation_key[std_hex] = mutated_hex
        key_log += f"{op_name:<8} {std_hex} -> {mutated_hex}\n"
        
    mutated_bytecode = []
    is_data_next = False
    
    for byte in standard_bytecode:
        if is_data_next:
            mutated_bytecode.append(byte) # Leave operand data untouched
            is_data_next = False
            continue
            
        new_op = mutation_key.get(byte, byte)
        mutated_bytecode.append(new_op)
        
        # Check if the instruction expects a data byte right after it
        if byte in (STANDARD_ISA["PUSH"], STANDARD_ISA["STORE"], STANDARD_ISA["LOAD"]):
            is_data_next = True

    return key_log, mutated_bytecode

# ==========================================
# TEST THE DYNAMIC COMPILER
# ==========================================
if __name__ == "__main__":
    # Look at this complex math! It requires Order of Operations.
    code = "let a = 10; print a + 5 * 2;"
    print(f"SOURCE CODE:\n{code}\n")
    
    std_bytes = generate_standard_bytecode(code)
    print(f"STANDARD BYTECODE:\n{' '.join(std_bytes)}\n")
    
    key_text, mut_bytes = mutate_bytecode(std_bytes)
    print(key_text)
    print(f"MUTATED BYTECODE:\n{' '.join(mut_bytes)}\n")