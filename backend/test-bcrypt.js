const bcrypt = require("bcrypt");

async function testBcrypt() {
    const password = "TestPassword123";

    // Generate password hash
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log("Original password:", password);
    console.log("Hashed password:", hashedPassword);

    // Compare original password with hash
    const isMatch = await bcrypt.compare(password, hashedPassword);

    console.log("Password verification:", isMatch);
}

testBcrypt();