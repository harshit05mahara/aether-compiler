#pragma once
#include <cstdint>
#include <vector>

enum class OpCode {
    // Stack Operations
    PUSH,   
    POP,    
    
    // Math Operations
    ADD,    
    SUB,    
    MUL,
    DIV,

    // Memory Operations (Variables)
    STORE,  
    LOAD,   

    // Control Flow (Loops and If/Else)
    CMP,    
    JMP,    
    JEQ,    
    JNE,    

    // System
    PRINT,  
    HALT,   
    
    COUNT   // Keep this at the bottom!
};

struct AetherKey {
    uint8_t map[static_cast<int>(OpCode::COUNT)];
};

struct AetherBinary {
    AetherKey key;
    std::vector<uint8_t> bytecode;
};