from lexer import Lexer

def main():
    print("==========================================")
    print("      AETHER COMPILER (PYTHON FRONTEND)   ")
    print("==========================================\n")

    # This is the High-Level Code you want to compile!
    source_code = """let a = 15;
let b = 25;
print a + b;"""

    print("[*] Source Code:")
    print(source_code + "\n")

    print("[*] Step 1: Running Lexer...\n")
    lexer = Lexer(source_code)
    tokens = lexer.tokenize()

    # Print the results nicely formatted
    print("--- [ LEXER OUTPUT ] ---")
    for token in tokens:
        # Formatting to keep the columns aligned
        print(f"Token: {token.type.name:<10} | Value: '{token.value}'")
    print("------------------------")

if __name__ == "__main__":
    main()