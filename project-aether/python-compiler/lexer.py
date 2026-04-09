import enum
from dataclasses import dataclass

# 1. Define all the grammar our language understands
class TokenType(enum.Enum):
    LET = "LET"
    PRINT = "PRINT"
    IDENTIFIER = "IDENTIFIER" # Variable names
    NUMBER = "NUMBER"
    EQUALS = "EQUALS"
    PLUS = "PLUS"
    MINUS = "MINUS"
    STAR = "STAR"
    SLASH = "SLASH"
    SEMICOLON = "SEMICOLON"
    EOF = "EOF"
    UNKNOWN = "UNKNOWN"

# 2. Structure for a single Token
@dataclass
class Token:
    type: TokenType
    value: str

# 3. The Lexer Engine
class Lexer:
    def __init__(self, source_code: str):
        self.source = source_code
        self.pos = 0

    def current_char(self):
        if self.pos >= len(self.source):
            return None
        return self.source[self.pos]

    def advance(self):
        self.pos += 1

    def skip_whitespace(self):
        while self.current_char() is not None and self.current_char().isspace():
            self.advance()

    def number(self) -> Token:
        result = ""
        while self.current_char() is not None and self.current_char().isdigit():
            result += self.current_char()
            self.advance()
        return Token(TokenType.NUMBER, result)

    def identifier_or_keyword(self) -> Token:
        result = ""
        while self.current_char() is not None and self.current_char().isalnum():
            result += self.current_char()
            self.advance()
            
        # Check if it's a reserved keyword
        if result == "let":
            return Token(TokenType.LET, result)
        elif result == "print":
            return Token(TokenType.PRINT, result)
            
        # Otherwise, it's a custom variable name (like 'a' or 'my_var')
        return Token(TokenType.IDENTIFIER, result)

    def tokenize(self) -> list[Token]:
        tokens = []
        
        while self.current_char() is not None:
            self.skip_whitespace()
            char = self.current_char()
            
            if char is None:
                break
                
            # If it's a number (e.g., 15)
            if char.isdigit():
                tokens.append(self.number())
                continue
                
            # If it's a letter (e.g., 'let' or 'a')
            if char.isalpha():
                tokens.append(self.identifier_or_keyword())
                continue
                
            # Handle Symbols
            if char == '=':
                tokens.append(Token(TokenType.EQUALS, "="))
            elif char == '+':
                tokens.append(Token(TokenType.PLUS, "+"))
            elif char == '-':
                tokens.append(Token(TokenType.MINUS, "-"))
            elif char == '*':
                tokens.append(Token(TokenType.STAR, "*"))
            elif char == '/':
                tokens.append(Token(TokenType.SLASH, "/"))
            elif char == ';':
                tokens.append(Token(TokenType.SEMICOLON, ";"))
            else:
                print(f"[!] Lexer Error: Unrecognized character '{char}'")
                tokens.append(Token(TokenType.UNKNOWN, char))
                
            self.advance()
            
        tokens.append(Token(TokenType.EOF, ""))
        return tokens